import { api, getAuthToken } from './api';

export type AssistantHistoryMessage = {
  role: 'user' | 'model';
  content: string;
};

export type AssistantStreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'status'; message: string }
  | { type: 'done' }
  | { type: 'error'; message: string };

type AssistantStreamHandler = (event: AssistantStreamEvent) => void;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseEvent(name: string, data: string): AssistantStreamEvent {
  const parsed: unknown = JSON.parse(data);
  if (!isRecord(parsed)) throw new Error('Réponse de streaming invalide.');

  if (name === 'delta' && typeof parsed.text === 'string') {
    return { type: 'delta', text: parsed.text };
  }
  if (name === 'status' && typeof parsed.message === 'string') {
    return { type: 'status', message: parsed.message };
  }
  if (name === 'done') return { type: 'done' };
  if (name === 'error' && typeof parsed.message === 'string') {
    return { type: 'error', message: parsed.message };
  }

  throw new Error('Événement de streaming inconnu.');
}

export async function streamAssistantChat(
  messages: AssistantHistoryMessage[],
  onEvent: AssistantStreamHandler,
  signal: AbortSignal,
  mode: 'account' | 'guest' = 'account',
): Promise<void> {
  const baseUrl = (api.defaults.baseURL ?? '/api').replace(/\/$/, '');
  const token = mode === 'account' ? await getAuthToken() : null;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const endpoint = mode === 'guest' ? '/assistant/guest-stream' : '/assistant/stream';
  const response = await fetch(`${baseUrl}${endpoint}`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ messages }),
    signal,
    credentials: 'include',
  });

  if (!response.ok) {
    const body = await response.text();
    let message = `La demande a échoué (${response.status}).`;
    try {
      const parsed: unknown = JSON.parse(body);
      if (isRecord(parsed) && typeof parsed.message === 'string') {
        message = parsed.message;
      }
    } catch {
      if (body.trim()) message = body.slice(0, 240);
    }
    throw new Error(message);
  }

  if (!response.body) {
    throw new Error('Le navigateur ne permet pas de recevoir le flux de réponse.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let eventName = 'message';
  let dataLines: string[] = [];

  const dispatch = () => {
    if (dataLines.length) {
      onEvent(parseEvent(eventName, dataLines.join('\n')));
    }
    eventName = 'message';
    dataLines = [];
  };

  const processLine = (line: string) => {
    if (!line) {
      dispatch();
      return;
    }
    if (line.startsWith(':')) return;

    const separator = line.indexOf(':');
    const field = separator < 0 ? line : line.slice(0, separator);
    const value = separator < 0 ? '' : line.slice(separator + 1).replace(/^ /, '');
    if (field === 'event') eventName = value;
    if (field === 'data') dataLines.push(value);
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    let newlineIndex = buffer.indexOf('\n');
    while (newlineIndex >= 0) {
      const line = buffer.slice(0, newlineIndex).replace(/\r$/, '');
      buffer = buffer.slice(newlineIndex + 1);
      processLine(line);
      newlineIndex = buffer.indexOf('\n');
    }
  }

  buffer += decoder.decode();
  if (buffer) processLine(buffer.replace(/\r$/, ''));
  dispatch();
}
