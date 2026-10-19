import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowUp,
  FileText,
  ImagePlus,
  LayoutDashboard,
  MessageCircle,
  Plus,
  Settings2,
  Sparkles,
  X,
} from 'lucide-react';

type AiAssistantModalProps = {
  onClose: () => void;
};

const suggestions = [
  {
    icon: MessageCircle,
    title: 'Analyser un trade',
    description: 'Identifiez les points forts et axes d’amélioration.',
    prompt: 'Aide-moi à analyser mon dernier trade et à comprendre ce que je peux améliorer.',
  },
  {
    icon: ImagePlus,
    title: 'Analyser un graphique',
    description: 'Importez une capture pour étudier votre setup.',
    prompt: 'Analyse ce graphique : identifie la tendance, les niveaux clés et les risques.',
  },
  {
    icon: FileText,
    title: 'Résumer ma semaine',
    description: 'Faites le point sur vos performances de trading.',
    prompt: 'Résume ma semaine de trading et aide-moi à repérer mes habitudes.',
  },
];

export function AiAssistantModal({ onClose }: AiAssistantModalProps) {
  const [prompt, setPrompt] = useState('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [submittedPrompt, setSubmittedPrompt] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previouslyFocusedElement =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';
    textareaRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusableElements = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not(:disabled), textarea:not(:disabled), input:not(:disabled)',
        );
        const first = focusableElements.item(0);
        const last = focusableElements.item(focusableElements.length - 1);

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previouslyFocusedElement?.focus();
    };
  }, [onClose]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = prompt.trim();

    if (!message && !attachedFile) {
      textareaRef.current?.focus();
      return;
    }

    setSubmittedPrompt(message || `Analyser le fichier « ${attachedFile?.name} »`);
    setPrompt('');
    setAttachedFile(null);
  }

  function startSuggestion(suggestionPrompt: string) {
    setPrompt(suggestionPrompt);
    textareaRef.current?.focus();
  }

  return (
    <div
      className="ai-modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="presentation"
    >
      <section
        aria-labelledby="ai-modal-title"
        aria-modal="true"
        className="ai-modal"
        ref={dialogRef}
        role="dialog"
      >
        <aside aria-label="Navigation de l’assistant" className="ai-modal-rail">
          <a aria-label="TradeConnect" className="ai-modal-brand" href="/">
            <span className="brand-mark"><Sparkles size={17} /></span>
            <span>TC</span>
          </a>
          <div className="ai-rail-main">
            <button aria-label="Accueil de l’assistant" className="ai-rail-button selected" type="button">
              <LayoutDashboard size={16} />
            </button>
            <button aria-label="Historique des conversations" className="ai-rail-button" type="button">
              <MessageCircle size={16} />
            </button>
            <button aria-label="Analyses enregistrées" className="ai-rail-button" type="button">
              <FileText size={16} />
            </button>
          </div>
          <div className="ai-rail-bottom">
            <button aria-label="Paramètres de l’assistant" className="ai-rail-button" type="button">
              <Settings2 size={16} />
            </button>
            <div aria-label="Profil Jean Dupont" className="ai-rail-avatar">JD</div>
          </div>
        </aside>

        <div className="ai-modal-content">
          <div className="ai-modal-topbar">
            <div className="ai-model-status"><span /> TRADECONNECT AI <i>APERÇU</i></div>
            <button aria-label="Fermer l’assistant" className="ai-close-button" onClick={onClose} type="button">
              <X size={18} />
            </button>
          </div>

          <div className="ai-modal-main">
            <img
              alt="Robot assistant IA TradeConnect"
              className="ai-robot-image"
              height={112}
              src="/ai-trading-robot.svg"
              width={112}
            />
            <p className="ai-greeting">Bonjour Jean</p>
            <h1 id="ai-modal-title">Comment puis-je vous aider&nbsp;?</h1>
            <p className="ai-intro">
              Votre copilote de trading est prêt à vous accompagner.
              <br />Posez une question ou choisissez une suggestion.
            </p>

            {submittedPrompt ? (
              <div className="ai-submitted-state">
                <div className="ai-user-message">
                  <span className="ai-message-label">VOTRE DEMANDE</span>
                  <p>{submittedPrompt}</p>
                </div>
                <div className="ai-connection-notice">
                  <Sparkles size={16} />
                  <p>
                    L’interface est prête. Connectez le service Gemini au backend pour recevoir une
                    réponse personnalisée.
                  </p>
                </div>
                <button className="ai-new-chat" onClick={() => setSubmittedPrompt('')} type="button">
                  <Plus size={14} /> Nouvelle demande
                </button>
              </div>
            ) : (
              <>
                <form className="ai-composer-wrap" onSubmit={handleSubmit}>
                  <div className="ai-pro-banner"><Sparkles size={13} /> Votre espace d’analyse de trading</div>
                  <div className="ai-composer">
                    {attachedFile && (
                      <div className="ai-file-chip">
                        <ImagePlus size={13} />
                        <span>{attachedFile.name}</span>
                        <button aria-label="Retirer le fichier" onClick={() => setAttachedFile(null)} type="button">
                          <X size={12} />
                        </button>
                      </div>
                    )}
                    <textarea
                      aria-label="Votre question pour l’assistant IA"
                      onChange={(event) => setPrompt(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && !event.shiftKey) {
                          event.preventDefault();
                          event.currentTarget.form?.requestSubmit();
                        }
                      }}
                      placeholder="Posez votre question sur un trade, une stratégie…"
                      ref={textareaRef}
                      rows={2}
                      value={prompt}
                    />
                    <div className="ai-composer-toolbar">
                      <div className="ai-composer-tools">
                        <input
                          accept="image/*,.pdf"
                          className="ai-file-input"
                          onChange={(event) => setAttachedFile(event.target.files?.[0] ?? null)}
                          ref={fileInputRef}
                          type="file"
                        />
                        <button
                          className="ai-tool-button"
                          onClick={() => fileInputRef.current?.click()}
                          type="button"
                        >
                          <ImagePlus size={13} /> <span>Importer un fichier</span>
                        </button>
                        <span className="ai-tool-hint">Images ou PDF</span>
                      </div>
                      <button
                        aria-label="Envoyer la demande"
                        className="ai-send-button"
                        disabled={!prompt.trim() && !attachedFile}
                        type="submit"
                      >
                        <ArrowUp size={16} />
                      </button>
                    </div>
                  </div>
                </form>

                <div className="ai-suggestions" aria-label="Suggestions">
                  {suggestions.map(({ icon: Icon, title, description, prompt: suggestionPrompt }) => (
                    <button
                      className="ai-suggestion-card"
                      key={title}
                      onClick={() => startSuggestion(suggestionPrompt)}
                      type="button"
                    >
                      <span className="ai-suggestion-icon"><Icon size={15} /></span>
                      <strong>{title}</strong>
                      <span>{description}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          <p className="ai-disclaimer">L’IA peut se tromper. Vérifiez toujours ses analyses avant de trader.</p>
        </div>
      </section>
    </div>
  );
}
