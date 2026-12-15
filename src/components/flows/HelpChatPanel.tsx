import { FileText, Route, Send, Sparkles, Trash2, X } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  askHelp,
  HelpApiError,
  type HelpLang,
  type HelpReply,
} from '../../api/helpApi';

interface HelpChatPanelProps {
  onClose: () => void;
  // A question typed in the search box. A new id means a new question.
  initialQuestion?: { id: number; text: string } | null;
  onOpenFlow: (flowKey: string) => void;
  onOpenService: (serviceId: string) => void;
}

interface HelpChatMessage {
  role: 'user' | 'assistant';
  content: string;
  // Only for assistant messages: the guides and services Kompi found.
  flows?: HelpReply['flows'];
  services?: HelpReply['services'];
}

// Common questions: a click opens the guide at once, no AI request needed.
const FAQ = [
  { id: 'moved', flowKey: 'anmeldung-nach-einzug' },
  { id: 'permit', flowKey: 'aufenthaltserlaubnis' },
  { id: 'job', flowKey: 'arbeitslosigkeit-jobsuche' },
  { id: 'marriage', flowKey: 'heirat' },
  { id: 'child', flowKey: 'kind-kita-schule' },
  { id: 'citizenship', flowKey: 'einbuergerung' },
] as const;

const resultButtonClass =
  'flex w-full cursor-pointer items-center gap-2 rounded-xl border border-teal-ink/20 bg-surface px-3 py-2 text-left text-sm font-semibold text-emerald-ink transition-colors hover:bg-teal-ink/10 focus-visible:outline-2 focus-visible:outline-teal-ink';

// The chat that helps to find the right guide or service.
export function HelpChatPanel({
  onClose,
  initialQuestion,
  onOpenFlow,
  onOpenService,
}: HelpChatPanelProps) {
  const { t, i18n } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const lang = i18n.language as HelpLang;
  const [messages, setMessages] = useState<HelpChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const handledQuestionId = useRef<number | null>(null);
  // Grows on every "clear", so an answer that arrives after it is ignored.
  const chatVersion = useRef(0);
  // Always the latest messages, so the history is correct inside effects.
  const messagesRef = useRef<HelpChatMessage[]>([]);
  messagesRef.current = messages;

  const ask = async (text: string) => {
    const history = messagesRef.current
      .slice(-10)
      .map(({ role, content }) => ({ role, content }));
    const version = chatVersion.current;
    setError(null);
    setMessages((current) => [...current, { role: 'user', content: text }]);
    setIsLoading(true);
    try {
      const answer = await askHelp(text, lang, history);
      if (version !== chatVersion.current) return;
      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          content: answer.reply,
          flows: answer.flows,
          services: answer.services,
        },
      ]);
    } catch (caught) {
      if (version !== chatVersion.current) return;
      setError(
        caught instanceof HelpApiError && caught.status === 429
          ? t('help.panel.errorBusy')
          : t('help.panel.error'),
      );
    } finally {
      if (version === chatVersion.current) setIsLoading(false);
    }
  };

  const clearChat = () => {
    chatVersion.current += 1;
    setMessages([]);
    setError(null);
    setIsLoading(false);
  };

  // Scroll to the newest message.
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, isLoading, error]);

  // A question from the search box is sent once per id.
  useEffect(() => {
    if (!initialQuestion || initialQuestion.id === handledQuestionId.current) {
      return;
    }
    handledQuestionId.current = initialQuestion.id;
    void ask(initialQuestion.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuestion]);

  const send = () => {
    const text = input.trim();
    if (!text || isLoading) return;
    setInput('');
    void ask(text);
  };

  return (
    <section
      aria-label={t('help.panel.title')}
      className="flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-[var(--radius-card)] border border-teal-ink/15 bg-surface text-foreground shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_5%,transparent),0_12px_32px_-12px_color-mix(in_srgb,var(--shadow-ink)_10%,transparent)]"
    >
      <header className="flex shrink-0 items-center gap-3 px-5 py-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-ink/10 text-teal-ink">
          <Sparkles size={17} aria-hidden="true" />
        </span>
        <h2 className="min-w-0 flex-1 text-base font-bold leading-snug text-emerald-ink">
          {t('help.panel.title')}
        </h2>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={clearChat}
            aria-label={t('help.panel.clear')}
            title={t('help.panel.clear')}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-teal-ink transition-colors hover:bg-background-soft focus-visible:outline-2 focus-visible:outline-teal-ink"
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        )}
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

      {/* Short divider that does not reach the edges, like in the other panels. */}
      <div className="mx-4 h-px shrink-0 bg-teal-ink/10" aria-hidden="true" />

      <div
        ref={listRef}
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 py-4"
      >
        <div className="flex items-end gap-2">
          {/* Waves once (the animation plays one time); a still image if motion is reduced. */}
          <img
            src={
              prefersReducedMotion
                ? '/kompi-hello-still.webp'
                : '/kompi-hello.webp'
            }
            alt=""
            width={64}
            height={64}
            className="h-16 w-16 shrink-0 select-none"
          />
          <p className="max-w-[80%] rounded-2xl rounded-bl-sm bg-background-soft px-4 py-2.5 text-sm leading-relaxed text-foreground/85">
            {t('help.panel.greeting')}
          </p>
        </div>
        {messages.length === 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-ink/70">
              {t('help.panel.faqTitle')}
            </p>
            {FAQ.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenFlow(item.flowKey)}
                className={resultButtonClass}
              >
                <Route size={15} aria-hidden="true" className="shrink-0" />
                {t(`help.faq.${item.id}`)}
              </button>
            ))}
          </div>
        )}
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={
              message.role === 'user'
                ? 'ml-auto max-w-[90%] rounded-2xl rounded-tr-sm bg-teal-ink px-4 py-2.5 text-sm leading-relaxed text-surface'
                : 'flex max-w-[95%] flex-col gap-2'
            }
          >
            {message.role === 'user' ? (
              message.content
            ) : (
              <>
                <p className="rounded-2xl rounded-tl-sm bg-background-soft px-4 py-2.5 text-sm leading-relaxed text-foreground/85">
                  {message.content}
                </p>
                {message.flows?.map((flow) => (
                  <button
                    key={flow.key}
                    type="button"
                    onClick={() => onOpenFlow(flow.key)}
                    className={resultButtonClass}
                  >
                    <Route size={15} aria-hidden="true" className="shrink-0" />
                    <span className="min-w-0">
                      <span className="block text-xs font-normal text-teal-ink/70">
                        {t('help.panel.guide')}
                      </span>
                      {flow.title}
                    </span>
                  </button>
                ))}
                {message.services?.map((service) => (
                  <button
                    key={service._id}
                    type="button"
                    onClick={() => onOpenService(service._id)}
                    className={resultButtonClass}
                  >
                    <FileText
                      size={15}
                      aria-hidden="true"
                      className="shrink-0"
                    />
                    <span className="min-w-0">{service.name}</span>
                  </button>
                ))}
              </>
            )}
          </div>
        ))}
        {isLoading && (
          <p className="max-w-[90%] rounded-2xl rounded-tl-sm bg-background-soft px-4 py-2.5 text-sm text-foreground/60">
            {t('help.panel.thinking')}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
      </div>

      <div className="mx-4 h-px shrink-0 bg-teal-ink/10" aria-hidden="true" />

      <form
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
        className="flex shrink-0 items-center gap-2 px-4 py-3"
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
          disabled={!input.trim() || isLoading}
          aria-label={t('help.panel.send')}
          title={t('help.panel.send')}
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-teal-ink text-surface transition-colors hover:bg-emerald-ink disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
        >
          <Send size={16} aria-hidden="true" />
        </button>
      </form>

      <p className="shrink-0 px-5 pb-3 text-[10px] leading-relaxed text-foreground/55">
        {t('help.panel.disclaimer')}
      </p>
    </section>
  );
}
