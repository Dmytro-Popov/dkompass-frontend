import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  Languages,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchFlow, type Flow, type FlowLang } from '../../api/flowApi';

// A service from the map that a step is based on.
export interface FlowServiceLink {
  nodeId: string;
  title: string;
  status: string; // 'pending' | 'in_progress' | 'completed' | ...(other map statuses)
}

interface FlowPanelProps {
  flowKey: string;
  lang: FlowLang;
  onClose: () => void;
  // True while this panel is the one shown on the right.
  isActive: boolean;
  // Tells the map which service the current step is about (null = none),
  // so the tree can show it at the same time.
  onFocusService: (mongoId: string | null) => void;
  // Puts the service into "in progress". Needs a logged-in user.
  onTakeToWork: (mongoId: string) => void;
  isAuthenticated: boolean;
  // Finds the map card for a service _id (null if it is not on the map).
  resolveService: (mongoId: string) => FlowServiceLink | null;
  onOpenService: (mongoId: string) => void;
}

const PRIMARY_BUTTON =
  'flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-teal-ink/20 bg-teal-ink px-5 py-2.5 text-center text-sm font-semibold text-surface transition-all duration-150 hover:bg-emerald-ink active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink';
const SECONDARY_BUTTON =
  'flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-teal-ink/25 bg-surface px-5 py-2.5 text-center text-sm font-semibold text-teal-ink transition-all duration-150 hover:bg-background-soft active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink';
const ANSWER_BUTTON =
  'flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-teal-ink/20 bg-background-soft px-4 py-3 text-left text-sm font-medium text-emerald-ink transition-all duration-150 hover:border-teal-ink/45 hover:bg-surface active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink';

function formatDate(value: string | null, lang: FlowLang): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(lang, { dateStyle: 'medium' }).format(date);
}

function sourceLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function FlowPanel({
  flowKey,
  lang,
  onClose,
  isActive,
  onFocusService,
  onTakeToWork,
  isAuthenticated,
  resolveService,
  onOpenService,
}: FlowPanelProps) {
  const { t } = useTranslation();
  const [flow, setFlow] = useState<Flow | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  // Ids of the steps the user has visited. The last one is the current step.
  const [path, setPath] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;

    fetchFlow(flowKey, lang)
      .then((loaded) => {
        if (cancelled) return;
        setFlow(loaded);
        // Changing the language keeps the current step.
        setPath((current) =>
          current.length > 0 ? current : [loaded.startStepId],
        );
      })
      .catch(() => {
        if (!cancelled) setHasError(true);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [flowKey, lang, reloadKey]);

  const currentId = path[path.length - 1];
  const step = flow?.steps.find((item) => item.id === currentId) ?? null;
  const service = step?.serviceId ? resolveService(step.serviceId) : null;

  // The callback changes on every render of the parent, so keep it in a ref
  // and run the effect only when the step (or visibility) changes.
  const focusRef = useRef(onFocusService);
  useEffect(() => {
    focusRef.current = onFocusService;
  });
  const stepServiceId = step?.serviceId ?? null;
  const hasStep = step !== null;
  useEffect(() => {
    if (isActive && hasStep) focusRef.current(stepServiceId);
  }, [isActive, hasStep, stepServiceId, currentId]);

  const goTo = (stepId: string) => setPath((current) => [...current, stepId]);
  const goBack = () => setPath((current) => current.slice(0, -1));
  const restart = () => flow && setPath([flow.startStepId]);

  const verifiedAt = formatDate(step?.verifiedAt ?? null, lang);
  const fetchedAt = formatDate(step?.fetchedAt ?? null, lang);
  const onlyOption = step?.next.length === 1 ? step.next[0] : undefined;

  return (
    <section
      aria-label={flow?.title ?? t('flows.panel.loading')}
      className="flex max-h-[calc(100dvh-112px)] w-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-teal-ink/15 bg-surface text-foreground shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_5%,transparent),0_12px_32px_-12px_color-mix(in_srgb,var(--shadow-ink)_10%,transparent)]"
    >
      <header className="flex shrink-0 items-start gap-3 border-b border-teal-ink/10 px-5 py-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-ink/70">
            {t('flows.panel.label')}
          </p>
          <h2 className="mt-0.5 text-base font-bold leading-snug text-emerald-ink">
            {flow?.title ?? t('flows.panel.loading')}
          </h2>
          {flow?.aiTranslated && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-teal-ink/10 px-2.5 py-0.5 text-xs font-medium text-teal-ink">
              <Languages size={12} aria-hidden="true" />
              {t('flows.panel.aiTranslated')}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('flows.panel.close')}
          title={t('flows.panel.close')}
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-teal-ink transition-colors hover:bg-background-soft focus-visible:outline-2 focus-visible:outline-teal-ink"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
        {isLoading && !flow && (
          <p className="text-sm text-foreground/65">{t('flows.panel.loading')}</p>
        )}

        {hasError && (
          <div role="alert" className="flex flex-col gap-3">
            <p className="text-sm text-foreground/75">{t('flows.panel.error')}</p>
            <button
              type="button"
              onClick={() => {
                setHasError(false);
                setIsLoading(true);
                setReloadKey((key) => key + 1);
              }}
              className={SECONDARY_BUTTON}
            >
              <RotateCcw size={15} aria-hidden="true" />
              {t('flows.panel.retry')}
            </button>
          </div>
        )}

        {flow && step && (
          <div className="flex flex-col gap-5">
            <p className="text-xs font-medium text-foreground/55">
              {t('flows.panel.step', { n: path.length })}
            </p>

            <div className="flex flex-col gap-2">
              <h3 className="text-lg font-bold leading-snug text-emerald-ink">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-foreground/80">
                {step.text}
              </p>
            </div>

            {/* The user answers a question, or just goes on. */}
            {step.next.length > 1 && (
              <ul className="flex flex-col gap-2">
                {step.next.map((option) => (
                  <li key={`${step.id}-${option.to}`}>
                    <button
                      type="button"
                      onClick={() => goTo(option.to)}
                      className={ANSWER_BUTTON}
                    >
                      <span>{option.condition ?? t('flows.panel.next')}</span>
                      <ArrowRight
                        size={16}
                        aria-hidden="true"
                        className="shrink-0 text-teal-ink"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {onlyOption && (
              <button
                type="button"
                onClick={() => goTo(onlyOption.to)}
                className={PRIMARY_BUTTON}
              >
                {onlyOption.condition ?? t('flows.panel.next')}
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            )}

            {step.kind === 'end' && (
              <button type="button" onClick={restart} className={PRIMARY_BUTTON}>
                <RotateCcw size={15} aria-hidden="true" />
                {t('flows.panel.restart')}
              </button>
            )}

            {service && step.serviceId && (
              <div className="flex flex-col gap-2 rounded-2xl border border-teal-ink/15 bg-background-soft p-3">
                <p className="text-xs font-semibold text-foreground/60">
                  {t('flows.panel.basedOn')}
                </p>
                <p className="text-sm font-medium leading-snug text-emerald-ink">
                  {service.title}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenService(step.serviceId!)}
                  className={SECONDARY_BUTTON}
                >
                  {t('flows.panel.openService')}
                </button>
                {service.status !== 'in_progress' && service.status !== 'completed' ? (
                  <button
                    type="button"
                    disabled={!isAuthenticated}
                    onClick={() => onTakeToWork(step.serviceId!)}
                    className={`${PRIMARY_BUTTON} disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    <Plus size={15} aria-hidden="true" />
                    {t('flows.panel.takeToWork')}
                  </button>
                ) : (
                  <p className="flex items-center justify-center gap-2 rounded-full bg-teal-ink/10 px-5 py-2.5 text-sm font-semibold text-teal-ink">
                    <Check size={15} aria-hidden="true" />
                    {service.status === 'completed'
                      ? t('flows.panel.done')
                      : t('flows.panel.inWork')}
                  </p>
                )}
                {service.status !== 'in_progress' && service.status !== 'completed' && !isAuthenticated && (
                  <p className="text-xs text-foreground/60">
                    {t('flows.panel.loginToTrack')}
                  </p>
                )}
              </div>
            )}

            {(step.sourceUrls.length > 0 || verifiedAt) && (
              <div className="flex flex-col gap-1.5 border-t border-teal-ink/10 pt-4 text-xs text-foreground/60">
                {step.sourceUrls.map((url) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium text-teal-ink underline-offset-2 hover:underline"
                  >
                    <ExternalLink size={12} aria-hidden="true" />
                    {t('flows.panel.source', { host: sourceLabel(url) })}
                  </a>
                ))}
                {verifiedAt && (
                  <p>{t('flows.panel.verifiedAt', { date: verifiedAt })}</p>
                )}
                {fetchedAt && (
                  <p>{t('flows.panel.fetchedAt', { date: fetchedAt })}</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <footer className="shrink-0 border-t border-teal-ink/10 px-5 py-3">
        {path.length > 1 && (
          <button
            type="button"
            onClick={goBack}
            className="mb-2 inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-teal-ink hover:underline focus-visible:outline-2 focus-visible:outline-teal-ink"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            {t('flows.panel.back')}
          </button>
        )}
        <p className="text-xs leading-relaxed text-foreground/55">
          {t('flows.panel.disclaimer')}
        </p>
      </footer>
    </section>
  );
}
