import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { ArrowUp, Brain, LoaderCircle, Maximize2, MessageCircle, Minimize2, Plus, Sparkles, X } from 'lucide-react';
import { streamAssistantChat, type AssistantHistoryMessage } from '../lib/assistantApi';

type AiAssistantModalProps = {
  isAuthenticated: boolean;
  onClose: () => void;
  onSignIn: () => void;
};

type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
  status?: string;
};

const accountSuggestions = [
  'Combien de trades ai-je enregistrés ?',
  'Résume ma performance de trading.',
  'Quelles sont mes dernières analyses sauvegardées ?',
];

export function AiAssistantModal({ isAuthenticated, onClose, onSignIn }: AiAssistantModalProps) {
  const isGuestTestMode = import.meta.env.DEV && !isAuthenticated;
  const canSend = isAuthenticated || isGuestTestMode;
  const suggestions = isGuestTestMode
    ? ['Comment construire un plan de trading ?', 'Quelle différence entre risque et rendement ?', 'Comment tenir un journal de trading ?']
    : accountSuggestions;
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    textareaRef.current?.focus();
    return () => abortControllerRef.current?.abort();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  function updateLastAssistantMessage(
    update: (message: ChatMessage) => ChatMessage,
  ): void {
    setMessages((current) => {
      const lastIndex = current.length - 1;
      if (lastIndex < 0 || current[lastIndex].role !== 'assistant') return current;
      const next = [...current];
      next[lastIndex] = update(next[lastIndex]);
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const question = prompt.trim();
    if (!question || !canSend || isSending) return;

    const history: AssistantHistoryMessage[] = [
      ...messages.map((message): AssistantHistoryMessage => ({
        role: message.role === 'assistant' ? 'model' as const : 'user' as const,
        content: message.content,
      })).filter((message) => message.content.trim()),
      { role: 'user' as const, content: question },
    ].slice(isGuestTestMode ? -5 : -10);

    setMessages((current) => [
      ...current,
      { role: 'user', content: question },
      {
        role: 'assistant',
        content: '',
        status: isGuestTestMode ? 'Connexion à Gemini…' : 'Connexion à vos données…',
      },
    ]);
    setPrompt('');
    setIsSending(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await streamAssistantChat(history, (event) => {
        if (event.type === 'delta') {
          updateLastAssistantMessage((message) => ({
            ...message,
            content: message.content + event.text,
            status: undefined,
          }));
        } else if (event.type === 'status') {
          updateLastAssistantMessage((message) => ({ ...message, status: event.message }));
        } else if (event.type === 'done') {
          updateLastAssistantMessage((message) => ({
            ...message,
            content: message.content || 'Aucune réponse texte n’a été générée. Reformulez votre demande.',
            status: undefined,
          }));
        } else {
          throw new Error(event.message);
        }
      }, controller.signal, isGuestTestMode ? 'guest' : 'account');
    } catch (error) {
      if (!controller.signal.aborted) {
        const message = error instanceof Error
          ? error.message
          : 'La réponse de l’assistant a échoué.';
        updateLastAssistantMessage((current) => ({
          ...current,
          content: current.content ? `${current.content}\n\n${message}` : message,
          status: undefined,
        }));
      }
    } finally {
      if (!controller.signal.aborted) setIsSending(false);
      if (abortControllerRef.current === controller) abortControllerRef.current = null;
    }
  }

  function handlePanelKeyDown(event: KeyboardEvent<HTMLElement>): void {
    if (event.key === 'Escape') {
      onClose();
      return;
    }

    if (event.key !== 'Tab' || !panelRef.current) return;
    const focusable = panelRef.current.querySelectorAll<HTMLElement>(
      'button:not(:disabled), textarea:not(:disabled)',
    );
    const first = focusable.item(0);
    const last = focusable.item(focusable.length - 1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  return (
    <section
      aria-labelledby="tc-ai-title"
      aria-modal={isExpanded}
      className={`tc-ai-chat-panel${isExpanded ? ' is-expanded' : ''}`}
      onKeyDown={handlePanelKeyDown}
      ref={panelRef}
      role="dialog"
    >
      <header className="tc-ai-chat-header">
        <span className="tc-ai-chat-brand"><Brain aria-hidden="true" size={17} /></span>
        <div className="tc-ai-chat-heading">
          <strong id="tc-ai-title">TradeConnect AI</strong>
          <span><i /> {isGuestTestMode ? 'Aperçu invité · test local' : 'Consultation privée'}</span>
        </div>
        <button
          aria-label="Nouvelle conversation"
          className="tc-ai-chat-icon-button"
          disabled={isSending}
          onClick={() => setMessages([])}
          title="Nouvelle conversation"
          type="button"
        >
          <Plus size={17} />
        </button>
        <button
          aria-expanded={isExpanded}
          aria-label={isExpanded ? 'Réduire la fenêtre de discussion' : 'Agrandir en plein écran'}
          className="tc-ai-chat-icon-button"
          onClick={() => setIsExpanded((expanded) => !expanded)}
          title={isExpanded ? 'Réduire la fenêtre' : 'Plein écran'}
          type="button"
        >
          {isExpanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>
        <button
          aria-label="Fermer l’assistant"
          className="tc-ai-chat-icon-button"
          onClick={onClose}
          type="button"
        >
          <X size={17} />
        </button>
      </header>

      <div aria-live="polite" className="tc-ai-chat-messages">
        {messages.length === 0 ? (
          <div className="tc-ai-chat-welcome">
            <span className="tc-ai-chat-welcome-icon"><Sparkles size={18} /></span>
            <h2>Que souhaitez-vous savoir&nbsp;?</h2>
            <p>{isGuestTestMode
              ? 'Posez une question générale sur le trading. Ce mode test ne consulte aucune donnée privée.'
              : 'Je peux consulter vos trades et les analyses déjà enregistrées.'}</p>
            <div className="tc-ai-chat-suggestions">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => {
                    setPrompt(suggestion);
                    textareaRef.current?.focus();
                  }}
                  type="button"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message, index) => (
            <article
              className={`tc-ai-chat-message ${message.role}`}
              key={`${index}-${message.role}`}
            >
              {message.role === 'assistant' && (
                <span className="tc-ai-message-avatar"><Brain size={13} /></span>
              )}
              <div className="tc-ai-message-bubble">
                {message.content && <p>{message.content}</p>}
                {message.status && (
                  <span className="tc-ai-message-status">
                    <LoaderCircle aria-hidden="true" size={12} />
                    {message.status}
                  </span>
                )}
              </div>
            </article>
          ))
        )}
        {!isAuthenticated && !isGuestTestMode && (
          <div className="tc-ai-auth-gate">
            <MessageCircle aria-hidden="true" size={19} />
            <strong>Connectez-vous pour consulter vos données</strong>
            <p>L’assistant ne peut accéder qu’aux trades de votre compte TradeConnect.</p>
            <button onClick={onSignIn} type="button">Se connecter</button>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <footer className="tc-ai-chat-footer">
        <p>{isGuestTestMode
          ? 'Mode invité temporaire · réponses générales Gemini, sans accès à vos trades.'
          : 'Lecture seule · aucune modification ni analyse payante sans action séparée.'}</p>
        <form className="tc-ai-chat-composer" onSubmit={(event) => void handleSubmit(event)}>
          <textarea
            aria-label={isGuestTestMode ? 'Votre question générale sur le trading' : 'Votre question sur vos données de trading'}
            disabled={!canSend || isSending}
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder={isGuestTestMode
              ? 'Posez une question générale…'
              : isAuthenticated ? 'Posez une question sur vos trades…' : 'Connectez-vous pour continuer'}
            maxLength={isGuestTestMode ? 2000 : undefined}
            ref={textareaRef}
            rows={2}
            value={prompt}
          />
          <button
            aria-label="Envoyer votre question"
            className="tc-ai-chat-send"
            disabled={!canSend || isSending || !prompt.trim()}
            type="submit"
          >
            {isSending ? <LoaderCircle aria-hidden="true" size={16} /> : <ArrowUp aria-hidden="true" size={17} />}
          </button>
        </form>
        <span className="tc-ai-chat-disclaimer">Vérifiez les chiffres importants dans votre journal.</span>
      </footer>
    </section>
  );
}
