import { ChevronDown, Route } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { FlowSummary } from '../../api/flowApi';

interface FlowsMenuProps {
  flows: readonly FlowSummary[];
  startedFlowKeys: readonly string[];
  openFlowKey: string | null;
  onOpenFlow: (flowKey: string) => void;
}

// One button with a drop-down list of the ready-made guides of this subcategory.
export function FlowsMenu({
  flows,
  startedFlowKeys,
  openFlowKey,
  onOpenFlow,
}: FlowsMenuProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Close on a click outside or on Escape.
  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  if (flows.length === 0) return null;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className="flex h-9 cursor-pointer items-center gap-2 rounded-full border border-teal-ink/15 bg-surface/90 px-3 text-xs font-semibold text-emerald-ink shadow-[0_2px_10px_color-mix(in_srgb,var(--shadow-ink)_8%,transparent)] backdrop-blur-md transition-colors duration-150 hover:bg-background-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
      >
        <Route size={14} aria-hidden="true" className="text-teal-ink" />
        <span>{t('flows.menu.button')}</span>
        <span className="rounded-full bg-teal-ink/10 px-1.5 py-0.5 text-[10.5px] tabular-nums text-teal-ink">
          {flows.length}
        </span>
        <ChevronDown
          size={14}
          aria-hidden="true"
          className={`text-foreground/50 transition-transform duration-200 motion-reduce:transition-none ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <ul
          aria-label={t('flows.menu.button')}
          className="absolute left-0 top-full z-40 mt-2 flex max-h-80 w-72 flex-col gap-2 overflow-y-auto p-1"
        >
          {flows.map((flow) => (
            <li key={flow.key}>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenFlow(flow.key);
                }}
                aria-current={openFlowKey === flow.key}
                className={`flex w-full cursor-pointer flex-col rounded-2xl border px-4 py-3 text-left shadow-[0_6px_18px_-10px_color-mix(in_srgb,var(--shadow-ink)_25%,transparent)] transition-colors duration-150 hover:border-teal-ink/40 hover:bg-background-soft focus-visible:outline-2 focus-visible:outline-teal-ink ${
                  openFlowKey === flow.key
                    ? 'border-teal-ink/50 bg-teal-ink/10'
                    : 'border-teal-ink/15 bg-surface'
                }`}
              >
                {startedFlowKeys.includes(flow.key) && (
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-teal-ink/70">
                    {t('flows.banner.continue')}
                  </span>
                )}
                <span className="line-clamp-2 text-sm font-semibold leading-snug text-emerald-ink">
                  {flow.title}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
