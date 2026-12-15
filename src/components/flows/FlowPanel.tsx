import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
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
  // Puts all given services into "in progress" (the whole guide).
  onTakeAllToWork: (mongoIds: string[]) => void;
  isAuthenticated: boolean;
  // Finds the map card for a service _id (null if it is not on the map).
  resolveService: (mongoId: string) => FlowServiceLink | null;
  onOpenService: (mongoId: string) => void;
}

const PRIMARY_BUTTON =
  'flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[1.375rem] border border-teal-ink/20 bg-teal-ink px-5 py-2.5 text-center text-sm font-semibold text-surface transition-all duration-150 hover:bg-emerald-ink active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink';
const SECONDARY_BUTTON =
  'flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[1.375rem] border border-teal-ink/25 bg-surface px-5 py-2.5 text-center text-sm font-semibold text-teal-ink transition-all duration-150 hover:bg-background-soft active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink';
// Same look as "Add to cabinet" in the service details panel.
const TAKE_BUTTON =
  'flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[1.375rem] border border-teal-ink/20 bg-background/25 px-5 py-2.5 text-center text-sm font-semibold text-emerald-ink transition-all duration-150 hover:bg-background/40 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink disabled:cursor-not-allowed disabled:opacity-50';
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
  onOpenService,
  onTakeAllToWork,
  isAuthenticated,
  resolveService,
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

  const verifiedAt = formatDate(step?.verifiedAt ?? null, lang);
  const fetchedAt = formatDate(step?.fetchedAt ?? null, lang);
  const onlyOption = step?.next.length === 1 ? step.next[0] : undefined;

  // The services on the way the user went, each one once. Shown at the end.
  const routeServices: { serviceId: string; service: FlowServiceLink }[] = [];
  if (flow && step?.kind === 'end') {
    for (const id of path) {
      const serviceId = flow.steps.find((item) => item.id === id)?.serviceId;
      const service = serviceId ? resolveService(serviceId) : null;
      if (serviceId && service && !routeServices.some((r) => r.serviceId === serviceId)) {
        routeServices.push({ serviceId, service });
      }
    }
  }
  const isRouteTaken =
    routeServices.length > 0 &&
    routeServices.every(
      ({ service }) =>
        service.status === 'in_progress' || service.status === 'completed',
    );

  return (
    <section
      aria-label={flow?.title ?? t('flows.panel.loading')}
      className="absolute inset-0 flex w-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-teal-ink/15 bg-surface text-foreground shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_5%,transparent),0_12px_32px_-12px_color-mix(in_srgb,var(--shadow-ink)_10%,transparent)]"
    >
      <header className="flex shrink-0 items-start gap-3 px-5 py-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-ink/70">
            {t('flows.panel.label')}
          </p>
          <h2 className="mt-0.5 text-base font-bold leading-snug text-emerald-ink">
            {flow?.title ?? t('flows.panel.loading')}
          </h2>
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

      {/* Short divider that does not reach the edges, like in the other panels. */}
      <div className="mx-4 h-px shrink-0 bg-teal-ink/10" aria-hidden="true" />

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
            <div className="flex items-center justify-between gap-3">
              {path.length > 1 && (
                <button
                  type="button"
                  onClick={goBack}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-teal-ink hover:underline focus-visible:outline-2 focus-visible:outline-teal-ink"
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  {t('flows.panel.back')}
                </button>
              )}
              {/* ml-auto keeps the step number on the right, also on step 1. */}
              <p className="ml-auto text-xs font-medium text-foreground/55">
                {t('flows.panel.step', { n: path.length })}
              </p>
            </div>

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

            {/* Last step: the services of the whole way. */}
            {routeServices.length > 0 && (
              <div className="rounded-2xl border border-teal-ink/15 bg-background-soft px-3.5 py-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-teal-ink/70">
                  {t('flows.panel.summaryTitle')}
                </p>
                <ol className="mt-1.5 flex flex-col gap-1.5">
                  {routeServices.map(({ serviceId, service }, index) => (
                    <li
                      key={serviceId}
                      className="flex gap-2 text-sm font-medium leading-snug text-emerald-ink"
                    >
                      <span className="shrink-0 tabular-nums text-teal-ink/70">
                        {index + 1}.
                      </span>
                      <span className="min-w-0">{service.title}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Pinned to the bottom: the service of this step and the sources. */}
      {flow && step && ((service && step.kind !== 'end' && step.serviceId) || step.sourceUrls.length > 0 || verifiedAt) && (
        <div className="flex shrink-0 flex-col gap-4 px-5 pb-3 pt-2">
          {/* Active card: opens the service details; there a "back to the guide" button appears. */}
          {service && step.kind !== 'end' && step.serviceId && (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-ink/70">
                {t('flows.panel.basedOn')}
              </p>
              <button
                type="button"
                onClick={() => onOpenService(step.serviceId as string)}
                className="flex w-full cursor-pointer items-center rounded-2xl border border-teal-ink/15 bg-background-soft px-3.5 py-2.5 text-left transition-colors duration-150 hover:border-teal-ink/40 hover:bg-teal-ink/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium leading-snug text-emerald-ink">
                    {service.title}
                  </span>
                  {(service.status === 'in_progress' ||
                    service.status === 'completed') && (
                    <span className="mt-1 block text-xs font-medium text-foreground/60">
                      {service.status === 'completed'
                        ? t('flows.panel.done')
                        : t('flows.panel.inWork')}
                    </span>
                  )}
                </span>
              </button>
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

      {/* "Next" / "Start again" sit at the bottom, under the sources. */}
      {flow && step && (onlyOption || (step.kind === 'end' && routeServices.length > 0)) && (
        <div className="flex shrink-0 flex-col gap-2 px-5 pb-4 pt-3">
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
          {step.kind === 'end' && routeServices.length > 0 && (
            isRouteTaken ? (
              <Link to="/profile" className={PRIMARY_BUTTON}>
                <ArrowRight size={16} aria-hidden="true" />
                {t('map.details.openInCabinet')}
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  disabled={!isAuthenticated}
                  onClick={() =>
                    onTakeAllToWork(routeServices.map((r) => r.serviceId))
                  }
                  className={TAKE_BUTTON}
                >
                  <Plus size={15} aria-hidden="true" />
                  {t('flows.panel.takeScenarioToWork')}
                </button>
                {!isAuthenticated && (
                  <p className="text-center text-xs text-foreground/60">
                    {t('flows.panel.loginToTrack')}
                  </p>
                )}
              </>
            )
          )}
        </div>
      )}

      <div className="mx-4 h-px shrink-0 bg-teal-ink/10" aria-hidden="true" />

      <footer className="shrink-0 px-5 py-3">
        <p className="text-xs leading-relaxed text-foreground/55">
          {t('flows.panel.disclaimer')}
        </p>
      </footer>
    </section>
  );
}
