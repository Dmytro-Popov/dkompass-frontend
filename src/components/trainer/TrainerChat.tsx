import { ArrowLeft, Send, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ChatApiError,
  deleteChat,
  fetchChatHistory,
  sendChatMessage,
  type ChatMessage,
} from '../../api/chatApi';
import { useAuth } from '../../auth/useAuth';
import { LANGUAGES } from '../../i18n';
import type { ServiceNode } from '../service-navigator/serviceData';
import { ChatText } from './ChatText';
import {
  EMPTY_INTAKE,
  TrainerIntake,
  TrainerIntakeFooter,
  useIntake,
  type IntakeAnswers,
} from './TrainerIntake';

type ErrorKind = 'load' | 'send' | 'busy' | null;

interface TrainerChatProps {
  node: ServiceNode;
  // Only the mobile sheet has a "back to details" button.
  onBack?: () => void;
}

export function TrainerChat({ node, onBack }: TrainerChatProps) {
  const { t, i18n } = useTranslation();
  const { token } = useAuth();
  const { buildMessage, needOptions } = useIntake();

  const serviceId = node.mongoId ?? null;
  const lang = LANGUAGES.find((language) => language === i18n.language) ?? 'de';

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(token && serviceId));
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<ErrorKind>(null);
  const [input, setInput] = useState('');
  const [intake, setIntake] = useState<IntakeAnswers>(EMPTY_INTAKE);
  const [skipIntake, setSkipIntake] = useState(false);
  // Preparation options the user already got in this session (expect/roleplay/vocab).
  const [usedNeeds, setUsedNeeds] = useState<string[]>([]);
  const [confirmClear, setConfirmClear] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  // Load the saved history when the chat opens.
  useEffect(() => {
    if (!token || !serviceId) return;
    let cancelled = false;

    fetchChatHistory(token, serviceId)
      .then((history) => {
        if (!cancelled) setMessages(history);
      })
      .catch(() => {
        if (!cancelled) setError('load');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, serviceId]);

  // Keep the newest message in view.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, isSending, isLoading]);

  async function send(text: string, fromInput: boolean) {
    if (!token || !serviceId || isSending) return;

    setError(null);
    setIsSending(true);
    setMessages((previous) => [...previous, { role: 'user', content: text }]);
    if (fromInput) setInput('');

    try {
      const result = await sendChatMessage(token, {
        serviceId,
        lang,
        message: text,
      });
      setMessages((previous) => [
        ...previous,
        { role: 'assistant', content: result.reply },
      ]);
    } catch (sendError) {
      // The server saves nothing when the request fails: undo the message.
      setMessages((previous) => previous.slice(0, -1));
      if (fromInput) setInput(text);
      setError(
        sendError instanceof ChatApiError && sendError.status === 429
          ? 'busy'
          : 'send',
      );
    } finally {
      setIsSending(false);
    }
  }

  async function handleClear() {
    if (!token || !serviceId) return;
    try {
      await deleteChat(token, serviceId);
      setMessages([]);
      setIntake(EMPTY_INTAKE);
      setSkipIntake(false);
      setUsedNeeds([]);
      setError(null);
    } catch {
      setError('send');
    } finally {
      setConfirmClear(false);
    }
  }

  if (!serviceId) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center px-6 py-10 text-sm text-foreground/70">
        {t('trainer.unavailable')}
      </div>
    );
  }

  const showIntake = !isLoading && messages.length === 0 && !skipIntake;
  // After an answer, offer the options the user has not used yet.
  const lastMessage = messages[messages.length - 1];
  const remainingNeeds =
    usedNeeds.length > 0 && lastMessage?.role === 'assistant' && !isSending
      ? needOptions.filter(
          (option) => option.key !== 'all' && !usedNeeds.includes(option.key),
        )
      : [];
  const hasLinks = (node.onlineLinks ?? []).length > 0;

  const errorText =
    error === 'busy'
      ? t('trainer.errorBusy')
      : error === 'load' || error === 'send'
        ? t('trainer.error')
        : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Top bar: back to the details (mobile), clear the chat */}
      {(onBack || messages.length > 0) && (
        <div className="flex shrink-0 items-center justify-between gap-2 px-5 pt-3 sm:px-6">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-teal-ink transition-colors hover:text-emerald-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>{t('trainer.back')}</span>
            </button>
          ) : (
            <span />
          )}

          {messages.length > 0 &&
            (confirmClear ? (
              <span className="flex items-center gap-2 text-xs text-foreground/70">
                <span>{t('trainer.clearConfirm')}</span>
                <button
                  type="button"
                  onClick={() => void handleClear()}
                  className="cursor-pointer font-semibold text-red-700 hover:underline"
                >
                  {t('trainer.clearYes')}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="cursor-pointer font-semibold text-teal-ink hover:underline"
                >
                  {t('trainer.clearNo')}
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-foreground/60 transition-colors hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
              >
                <Trash2 size={13} aria-hidden="true" />
                <span>{t('trainer.clear')}</span>
              </button>
            ))}
        </div>
      )}

      {/* Messages */}
      <div
        ref={listRef}
        aria-live="polite"
        className="min-h-[260px] flex-1 space-y-3 overflow-y-auto px-5 py-4 [scrollbar-width:thin] sm:px-6"
      >
        {/* Kompi opens the chat, like in the help chat. */}
        <div className="flex items-end gap-2">
          <img
            src="/Kompi-teacher.webp"
            alt=""
            width={64}
            height={64}
            draggable={false}
            className="h-16 w-16 shrink-0 select-none object-contain"
          />
          <div className="max-w-[80%] space-y-1.5 rounded-2xl rounded-bl-sm bg-background-soft px-4 py-2.5 text-sm leading-relaxed text-foreground/85">
            <p>{t('trainer.greeting')}</p>
            {showIntake && <p>{t('trainer.intake.intro')}</p>}
            <p className="text-xs text-foreground/65">{t('trainer.privacy')}</p>
          </div>
        </div>

        {isLoading && (
          <p className="text-xs text-foreground/60">{t('trainer.loading')}</p>
        )}

        {showIntake && (
          <TrainerIntake
            value={intake}
            onChange={setIntake}
            disabled={isSending}
          />
        )}

        {!isLoading && !showIntake && messages.length === 0 && (
          <p className="text-xs text-foreground/60">{t('trainer.emptyHint')}</p>
        )}

        {messages.map((message, index) =>
          message.role === 'user' ? (
            <div key={index} className="flex justify-end">
              <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-teal-ink px-3.5 py-2.5 text-sm text-surface">
                {message.content}
              </div>
            </div>
          ) : (
            <div key={index} className="flex items-start gap-2">
              <div className="max-w-[88%] rounded-2xl rounded-bl-md border border-teal-ink/10 bg-background-soft/80 px-3.5 py-2.5 text-sm text-foreground/85">
                {message.content.trim() ? (
                  <ChatText text={message.content} />
                ) : (
                  <p className="italic text-foreground/60">
                    {t('trainer.emptyReply')}
                  </p>
                )}
              </div>
            </div>
          ),
        )}

        {remainingNeeds.length > 0 && (
          <div className="pt-1">
            <p className="mb-2 text-xs font-semibold text-emerald-ink">
              {t('trainer.moreTitle')}
            </p>
            <div className="flex flex-wrap gap-2">
              {remainingNeeds.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => {
                    setUsedNeeds((previous) => [...previous, option.key]);
                    void send(
                      `${t('trainer.intake.summaryNeed')}: ${option.label}.`,
                      false,
                    );
                  }}
                  className="cursor-pointer rounded-full border border-teal-ink/20 bg-surface px-3.5 py-1.5 text-xs font-semibold text-teal-ink transition-colors duration-150 hover:border-teal-ink/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink sm:text-sm"
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {isSending && (
          <p className="text-xs text-foreground/60">{t('trainer.thinking')}</p>
        )}
        {errorText && (
          <p role="alert" className="text-xs font-medium text-red-700">
            {errorText}
          </p>
        )}
      </div>

      {/* Short divider that does not reach the edges, like in the other panels. */}
      <div className="mx-4 h-px shrink-0 bg-teal-ink/10" aria-hidden="true" />

      {showIntake && (
        <TrainerIntakeFooter
          value={intake}
          onChange={setIntake}
          disabled={isSending}
          onStart={() => {
            // 'all' covers every option, so nothing is left to suggest.
            setUsedNeeds(
              intake.need === 'all'
                ? ['expect', 'roleplay', 'vocab']
                : intake.need
                  ? [intake.need]
                  : [],
            );
            void send(buildMessage(intake), false);
          }}
          onSkip={() => {
            // Keep what the user already typed: move it to the chat input.
            if (intake.topic.trim()) setInput(intake.topic.trim());
            setIntake((prev) => ({ ...prev, topic: '' }));
            setSkipIntake(true);
          }}
        />
      )}

      {/* Input */}
      {!showIntake && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const text = input.trim();
            if (text) void send(text, true);
          }}
          className="flex shrink-0 items-center gap-2 bg-surface px-5 py-3 sm:px-6"
        >
          <input
            type="text"
            value={input}
            maxLength={600}
            disabled={isLoading || isSending}
            onChange={(event) => setInput(event.target.value)}
            placeholder={t('trainer.inputPlaceholder')}
            aria-label={t('trainer.inputPlaceholder')}
            className="min-h-10 min-w-0 flex-1 rounded-full border border-teal-ink/15 bg-background-soft px-4 text-sm outline-none focus-visible:border-teal-ink/40 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading || isSending}
            aria-label={t('trainer.send')}
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-teal-ink text-surface transition-colors hover:bg-emerald-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send size={16} aria-hidden="true" />
          </button>
        </form>
      )}

      <div className="mx-4 h-px shrink-0 bg-teal-ink/10" aria-hidden="true" />

      {/* Warning at the very bottom, like in the help chat. */}
      <footer className="flex min-h-[68px] shrink-0 flex-col justify-center space-y-0.5 px-5 py-3 text-[10px] leading-relaxed text-foreground/55 sm:px-6">
        <p>{t('trainer.disclaimer')}</p>
        {hasLinks && <p>{t('trainer.linksHint')}</p>}
      </footer>
    </div>
  );
}
