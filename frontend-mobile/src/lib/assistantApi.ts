import { API_BASE_URL, getAuthToken } from './api';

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

function parseSseEvent(name: string, data: string): AssistantStreamEvent {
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

/**
 * Streams SSE events from the TradeConnect AI Coach backend.
 * Uses XMLHttpRequest incremental progress so streaming works reliably on both iOS/Android Hermes and Web.
 */
export async function streamAssistantChat(
  messages: AssistantHistoryMessage[],
  onEvent: AssistantStreamHandler,
  signal: AbortSignal,
  mode: 'account' | 'guest' = 'account',
): Promise<void> {
  const baseUrl = API_BASE_URL.replace(/\/$/, '');
  const token = mode === 'account' ? await getAuthToken() : null;
  const endpoint = mode === 'guest' ? '/assistant/guest-stream' : '/assistant/stream';
  const url = `${baseUrl}${endpoint}`;

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let processedLength = 0;
    let lineBuffer = '';
    let eventName = 'message';
    let dataLines: string[] = [];
    let settled = false;

    const dispatch = () => {
      if (dataLines.length > 0) {
        try {
          onEvent(parseSseEvent(eventName, dataLines.join('\n')));
        } catch (err) {
          if (!settled) {
            settled = true;
            reject(err);
          }
        }
      }
      eventName = 'message';
      dataLines = [];
    };

    const processChunk = (chunkText: string) => {
      lineBuffer += chunkText;
      let newlineIndex = lineBuffer.indexOf('\n');
      while (newlineIndex >= 0) {
        const line = lineBuffer.slice(0, newlineIndex).replace(/\r$/, '');
        lineBuffer = lineBuffer.slice(newlineIndex + 1);
        if (!line) {
          dispatch();
        } else if (!line.startsWith(':')) {
          const separator = line.indexOf(':');
          const field = separator < 0 ? line : line.slice(0, separator);
          const value = separator < 0 ? '' : line.slice(separator + 1).replace(/^ /, '');
          if (field === 'event') eventName = value;
          if (field === 'data') dataLines.push(value);
        }
        newlineIndex = lineBuffer.indexOf('\n');
      }
    };

    const onAbort = () => {
      xhr.abort();
      if (!settled) {
        settled = true;
        resolve();
      }
    };

    if (signal.aborted) {
      resolve();
      return;
    }
    signal.addEventListener('abort', onAbort, { once: true });

    xhr.open('POST', url);
    xhr.setRequestHeader('Content-Type', 'application/json');
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }

    xhr.onprogress = () => {
      const text = xhr.responseText || '';
      if (text.length > processedLength) {
        const delta = text.slice(processedLength);
        processedLength = text.length;
        processChunk(delta);
      }
    };

    xhr.onload = () => {
      signal.removeEventListener('abort', onAbort);
      if (settled) return;

      const text = xhr.responseText || '';
      if (xhr.status < 200 || xhr.status >= 300) {
        let message = `La demande a échoué (${xhr.status}).`;
        try {
          const parsed: unknown = JSON.parse(text);
          if (isRecord(parsed) && typeof parsed.message === 'string') {
            message = parsed.message;
          }
        } catch {
          if (text.trim()) message = text.slice(0, 220);
        }
        settled = true;
        reject(new Error(message));
        return;
      }

      if (text.length > processedLength) {
        processChunk(text.slice(processedLength));
      }
      if (lineBuffer.trim()) {
        processChunk('\n');
      }
      dispatch();
      settled = true;
      resolve();
    };

    xhr.onerror = () => {
      signal.removeEventListener('abort', onAbort);
      if (!settled) {
        settled = true;
        reject(new Error('Impossible de joindre l’assistant TradeConnect. Vérifiez votre connexion au serveur.'));
      }
    };

    xhr.send(JSON.stringify({ messages }));
  });
}
