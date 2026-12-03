import type { ServiceNode, ServiceStatus } from './serviceData';

export const ICON_STROKE_WIDTH = 2;
export const ICON_BOX_PRIMARY =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-teal-ink transition-colors duration-150';
export const ICON_BOX_COMPACT =
  'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-teal-ink transition-colors duration-150';

export const SERVICE_STATUS_STYLES: Record<
  ServiceStatus,
  {
    label: string;
    text: string;
    dot: string;
    badge: string;
    icon: string;
    button: string;
    card: string;
    cardIcon: string;
    cardTitle: string;
    cardChevron: string;
    cardDescription: string;
    cardStatus: string;
    mobileCard: string;
    mobileIcon: string;
    mobileTitle: string;
    mobileDescription: string;
    mobileBadge: string;
    mapTile: string;
    spine: string;
    edge: string;
    edgeDash: boolean;
  }
> = {
  completed: {
    label: 'Completed',
    text: 'text-teal-ink',
    dot: 'bg-peach border border-teal-ink',
    badge:
      'border-[1.5px] border-teal-ink bg-peach text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]',
    icon: 'border-teal-ink bg-teal-ink text-mint',
    button: 'border-teal-ink bg-teal-ink text-surface shadow-[3px_3px_0_var(--emerald-ink)]',
    card:
      'border-2 border-teal-ink bg-teal-ink text-surface shadow-[3px_3px_0_var(--emerald-ink)] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:bg-emerald-ink hover:shadow-[5px_5px_0_var(--emerald-ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_var(--emerald-ink)]',
    cardIcon: 'border-emerald-ink bg-mint text-teal-ink shadow-[2px_2px_0_var(--emerald-ink)]',
    cardTitle: 'text-surface',
    cardChevron: 'text-mint',
    cardDescription: 'text-surface/85',
    cardStatus:
      'inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-emerald-ink bg-peach px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.04em] text-teal-ink shadow-[2px_2px_0_var(--emerald-ink)]',
    mobileCard:
      'border-2 border-teal-ink bg-teal-ink text-surface shadow-[3px_3px_0_var(--emerald-ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--emerald-ink)]',
    mobileIcon: 'border-emerald-ink bg-mint text-teal-ink shadow-[2px_2px_0_var(--emerald-ink)]',
    mobileTitle: 'text-surface',
    mobileDescription: 'text-surface/85',
    mobileBadge: 'border-[1.5px] border-emerald-ink bg-peach text-teal-ink',
    mapTile: 'border-2 border-teal-ink bg-teal-ink text-mint shadow-[3px_3px_0_var(--emerald-ink)]',
    spine: 'bg-teal-ink',
    edge: 'var(--teal-ink)',
    edgeDash: false,
  },
  in_progress: {
    label: 'In progress',
    text: 'text-teal-ink',
    dot: 'bg-teal-ink',
    badge:
      'border-[1.5px] border-teal-ink bg-acid-yellow text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]',
    icon: 'border-teal-ink bg-mint text-teal-ink',
    button: 'border-teal-ink bg-surface text-teal-ink shadow-[3px_3px_0_var(--teal-ink)]',
    card:
      'border-2 border-teal-ink bg-surface text-teal-ink shadow-[4px_4px_0_var(--teal-ink)] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[6px_6px_0_var(--teal-ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_var(--teal-ink)]',
    cardIcon: 'border-teal-ink bg-mint text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]',
    cardTitle: 'text-teal-ink',
    cardChevron: 'text-teal-ink',
    cardDescription: 'text-foreground/85',
    cardStatus:
      'inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-teal-ink bg-acid-yellow px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.04em] text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]',
    mobileCard:
      'border-2 border-teal-ink bg-surface text-teal-ink shadow-[3px_3px_0_var(--teal-ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--teal-ink)]',
    mobileIcon: 'border-teal-ink bg-mint text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]',
    mobileTitle: 'text-teal-ink',
    mobileDescription: 'text-foreground/85',
    mobileBadge: 'border-[1.5px] border-teal-ink bg-acid-yellow text-teal-ink',
    mapTile: 'border-2 border-teal-ink bg-mint text-teal-ink shadow-[3px_3px_0_var(--teal-ink)]',
    spine: 'bg-teal-ink',
    edge: 'var(--teal-ink)',
    edgeDash: false,
  },
  attention_required: {
    label: 'Action needed',
    text: 'text-teal-ink',
    dot: 'bg-peach border border-teal-ink',
    badge:
      'border-[1.5px] border-teal-ink bg-amber-pill text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]',
    icon: 'border-teal-ink bg-peach text-teal-ink',
    button: 'border-teal-ink bg-butter text-teal-ink shadow-[3px_3px_0_var(--teal-ink)]',
    card:
      'border-2 border-teal-ink bg-butter text-teal-ink shadow-[3px_3px_0_var(--teal-ink)] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[5px_5px_0_var(--teal-ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_var(--teal-ink)]',
    cardIcon: 'border-teal-ink bg-peach text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]',
    cardTitle: 'text-teal-ink',
    cardChevron: 'text-teal-ink',
    cardDescription: 'text-foreground/85',
    cardStatus:
      'inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-teal-ink bg-peach px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.04em] text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]',
    mobileCard:
      'border-2 border-teal-ink bg-butter text-teal-ink shadow-[3px_3px_0_var(--teal-ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--teal-ink)]',
    mobileIcon: 'border-teal-ink bg-peach text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]',
    mobileTitle: 'text-teal-ink',
    mobileDescription: 'text-foreground/85',
    mobileBadge: 'border-[1.5px] border-teal-ink bg-peach text-teal-ink',
    mapTile: 'border-2 border-teal-ink bg-peach text-teal-ink shadow-[3px_3px_0_var(--teal-ink)]',
    spine: 'bg-peach',
    edge: 'var(--peach)',
    edgeDash: false,
  },
  pending: {
    label: 'Up next',
    text: 'text-teal-ink',
    dot: 'bg-surface border border-teal-ink',
    badge:
      'border-[1.5px] border-teal-ink bg-surface text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]',
    icon: 'border-teal-ink bg-background-soft text-teal-ink',
    button: 'border-teal-ink bg-surface text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]',
    card:
      'border-[1.5px] border-teal-ink/80 bg-cream text-teal-ink shadow-[2px_2px_0_var(--teal-ink)] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:border-teal-ink hover:bg-surface hover:shadow-[4px_4px_0_var(--teal-ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_var(--teal-ink)]',
    cardIcon: 'border-teal-ink/80 bg-background-soft text-teal-ink',
    cardTitle: 'text-teal-ink',
    cardDescription: 'text-teal-ink/75',
    cardChevron: 'text-teal-ink/75 group-hover:text-teal-ink',
    cardStatus:
      'inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-teal-ink bg-surface px-3 py-0.5 text-[11px] font-bold uppercase tracking-[0.04em] text-teal-ink',
    mobileCard:
      'border-[1.5px] border-teal-ink/85 bg-surface text-teal-ink shadow-[2px_2px_0_var(--teal-ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--teal-ink)]',
    mobileIcon: 'border-teal-ink/80 bg-background-soft text-teal-ink',
    mobileTitle: 'text-teal-ink',
    mobileDescription: 'text-teal-ink/75',
    mobileBadge: 'border-[1.5px] border-teal-ink bg-background-soft text-teal-ink',
    mapTile: 'border-[1.5px] border-teal-ink bg-surface text-teal-ink shadow-[2px_2px_0_var(--teal-ink)]',
    spine: 'bg-teal-ink/35',
    edge: 'color-mix(in srgb, var(--teal-ink) 45%, transparent)',
    edgeDash: true,
  },
};

export function getServiceStatus(
  service: ServiceNode,
  completedStepIds: ReadonlySet<string>,
): ServiceStatus {
  if (completedStepIds.has(service.id)) return 'completed';
  if (service.previousStepId && completedStepIds.has(service.previousStepId)) {
    return 'in_progress';
  }
  return service.status;
}

export function getServiceEdgeStatus(
  parent: ServiceNode,
  child: ServiceNode,
  completedStepIds: ReadonlySet<string>,
): ServiceStatus {
  const parentStatus = getServiceStatus(parent, completedStepIds);
  const childStatus = getServiceStatus(child, completedStepIds);

  if (parentStatus === 'completed' || childStatus === 'completed') return 'completed';
  if (parentStatus === 'pending' && childStatus === 'pending') return 'pending';
  return 'in_progress';
}

export function getServiceDocuments(
  service: ServiceNode,
  categoryDocuments?: readonly string[],
): readonly string[] {
  return service.documents ?? categoryDocuments ?? [];
}

export function getShortServiceTitle(service: ServiceNode): string {
  return service.shortTitle ?? service.title.split(/\s+/).slice(0, 2).join(' ');
}
