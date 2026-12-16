import { ChevronDown, Info } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getDocumentChildren,
  getDocumentParents,
  splitCondition,
  type DocumentShape,
} from '../progress/documentTree';
import { ICON_STROKE } from './servicePresentation';

interface ServiceDocumentListProps {
  documents: readonly string[];
  // Same length as `documents`. Without levels the list is flat.
  levels?: readonly number[];
  anyOf?: readonly boolean[];
  optional?: readonly boolean[];
  // true = a remark, not a document (shown as information).
  notes?: readonly boolean[];
  // Open every group (for example while a search highlights words).
  forceOpen?: boolean;
  renderText?: (text: string) => ReactNode;
}

// Read-only list of required documents. A document that has sub-documents is a
// group and opens like an accordion. The top groups start open, deeper ones closed.
// Give it a `key` that changes with the service, so the open/closed state starts fresh.
export function ServiceDocumentList({
  documents,
  levels,
  anyOf,
  optional,
  notes,
  forceOpen = false,
  renderText = (text) => text,
}: ServiceDocumentListProps) {
  const { t } = useTranslation();

  const shapes: DocumentShape[] = documents.map((_, index) => ({
    level: levels?.[index] ?? 0,
    anyOf: anyOf?.[index] ?? false,
    optional: optional?.[index] ?? false,
    note: notes?.[index] ?? false,
  }));
  const children = getDocumentChildren(shapes);
  const parents = getDocumentParents(children);

  const [closed, setClosed] = useState<ReadonlySet<number>>(
    () =>
      new Set(
        shapes.flatMap((shape, index) =>
          children[index]!.length > 0 && shape.level >= 1 ? [index] : [],
        ),
      ),
  );

  const toggle = (index: number) =>
    setClosed((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });

  // An item is hidden when one of the groups above it is closed.
  const isVisible = (index: number) => {
    if (forceOpen) return true;
    for (let parent = parents[index]; parent != null; parent = parents[parent]) {
      if (closed.has(parent)) return false;
    }
    return true;
  };

  return (
    <ul className="space-y-2.5">
      {documents.map((doc, index) => {
        if (!isVisible(index)) return null;
        const shape = shapes[index]!;
        if (shape.note) {
          return (
            <li key={`${index}:${doc}`} style={{ marginLeft: `${shape.level * 1.25}rem` }}>
              <p className="flex items-start gap-2 rounded-lg bg-amber-soft/30 px-2 py-1.5 text-xs leading-relaxed text-foreground/70">
                <Info
                  size={14}
                  {...ICON_STROKE}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-teal-ink"
                />
                <span>{renderText(doc)}</span>
              </p>
            </li>
          );
        }
        const isGroup = children[index]!.length > 0;
        const isOpen = forceOpen || !closed.has(index);
        const { condition, rest } = splitCondition(doc, shape.optional);
        // "Only if it applies to you" goes above the text, so it cannot be missed.
        const optionalLabel = shape.optional && (
          <span className="mb-1 block">
            <span className="inline-block rounded-full border border-teal-ink/25 bg-amber-soft/50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-ink">
              {t('progress.documents.optional')}
            </span>
          </span>
        );
        const text = (
          <>
            {condition && <span className="font-semibold">{renderText(condition)}</span>}
            {renderText(rest)}
            {isGroup && shape.anyOf && (
              <span className="ml-1.5 text-xs font-semibold text-teal-ink/80">
                {t('progress.documents.anyOf')}
              </span>
            )}
          </>
        );

        return (
          <li key={`${index}:${doc}`} style={{ marginLeft: `${shape.level * 1.25}rem` }}>
            {isGroup ? (
              <button
                type="button"
                onClick={() => toggle(index)}
                aria-expanded={isOpen}
                className="flex w-full cursor-pointer items-start gap-2 rounded-lg text-left text-sm font-medium leading-relaxed text-foreground/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
              >
                <ChevronDown
                  size={16}
                  {...ICON_STROKE}
                  aria-hidden="true"
                  className={`mt-1 shrink-0 text-teal-ink transition-transform duration-200 motion-reduce:transition-none ${
                    isOpen ? '' : '-rotate-90'
                  }`}
                />
                <span className="min-w-0">
                  {optionalLabel}
                  {text}
                </span>
              </button>
            ) : (
              <div className="flex items-start gap-2.5 text-sm font-normal leading-relaxed text-foreground/80">
                <span
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-ink/50"
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  {optionalLabel}
                  {text}
                </span>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
