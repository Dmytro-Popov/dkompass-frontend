import { Send, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface HelpChatPanelProps {
  onClose: () => void;
  // A question typed in the search box. A new id means a new question.
  initialQuestion?: { id: number; text: string } | null;
}

interface HelpMessage {
  role: 'user' | 'assistant';
  content: string;
}

// The chat that helps to find the right service.
// UI only for now: it is not connected to the backend yet.
export function HelpChatPanel({ onClose, initialQuestion }: HelpChatPanelProps) {
  const { t } = useTranslation();
  const [messages, setMessages] = useState<HelpMessage[]>([]);
  const [input, setInput] = useState('');
  const [handledQuestionId, setHandledQuestionId] = useState<number | null>(
    null,
  );
  const listRef = useRef<HTMLDivElement>(null);

  const ask = (text: string) => {
    // TODO: send the text to the backend (search through the service index)
    // and show the real answer with links to the found services.
    setMessages((current) => [
      ...current,
      { role: 'user', content: text },
      { role: 'assistant', content: t('help.panel.notConnected') },
    ]);
  };

  // Scroll to the newest message.
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages]);

  // A question from the search box is added once (React allows setting state
  // while rendering when it depends on a changed prop).
  if (initialQuestion && initialQuestion.id !== handledQuestionId) {
    setHandledQuestionId(initialQuestion.id);
    ask(initialQuestion.text);
  }

  const send = () => {
    const text = input.trim();
    if (!text) return;
    setInput('');
    ask(text);
  };

  return (
    <section
      aria-label={t('help.panel.title')}
      className="flex max-h-[calc(100dvh-112px)] w-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-teal-ink/15 bg-surface text-foreground shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_5%,transparent),0_12px_32px_-12px_color-mix(in_srgb,var(--shadow-ink)_10%,transparent)]"
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-teal-ink/10 px-5 py-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-ink/10 text-teal-ink">
          <Sparkles size={17} aria-hidden="true" />
        </span>
        <h2 className="min-w-0 flex-1 text-base font-bold leading-snug text-emerald-ink">
          {t('help.panel.title')}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('help.panel.close')}
          title={t('help.panel.close')}
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-teal-ink transition-colors hover:bg-background-soft focus-visible:outline-2 focus-visible:outline-teal-ink"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </header>

      <div
        ref={listRef}
        className="flex min-h-[16rem] flex-1 flex-col gap-3 overflow-y-auto px-5 py-4"
      >
        <p className="max-w-[90%] rounded-2xl rounded-tl-sm bg-background-soft px-4 py-2.5 text-sm leading-relaxed text-foreground/85">
          {t('help.panel.greeting')}
        </p>
        {messages.map((message, index) => (
          <p
            key={`${message.role}-${index}`}
            className={
              message.role === 'user'
                ? 'ml-auto max-w-[90%] rounded-2xl rounded-tr-sm bg-teal-ink px-4 py-2.5 text-sm leading-relaxed text-surface'
                : 'max-w-[90%] rounded-2xl rounded-tl-sm bg-background-soft px-4 py-2.5 text-sm leading-relaxed text-foreground/85'
            }
          >
            {message.content}
          </p>
        ))}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
        className="flex shrink-0 items-center gap-2 border-t border-teal-ink/10 px-4 py-3"
      >
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          maxLength={300}
          placeholder={t('help.panel.placeholder')}
          aria-label={t('help.panel.placeholder')}
          className="min-h-10 min-w-0 flex-1 rounded-full border border-teal-ink/20 bg-background-soft px-4 text-sm text-foreground placeholder:text-foreground/45 focus-visible:outline-2 focus-visible:outline-teal-ink"
        />
        <button
          type="submit"
          disabled={!input.trim()}
          aria-label={t('help.panel.send')}
          title={t('help.panel.send')}
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-teal-ink text-surface transition-colors hover:bg-emerald-ink disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
        >
          <Send size={16} aria-hidden="true" />
        </button>
      </form>

      <p className="shrink-0 px-5 pb-3 text-xs leading-relaxed text-foreground/55">
        {t('help.panel.disclaimer')}
      </p>
    </section>
  );
}
