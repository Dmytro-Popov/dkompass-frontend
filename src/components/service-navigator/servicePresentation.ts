import type { ServiceNode, ServiceStatus } from './serviceData';

export const ICON_STROKE_WIDTH = 1.75;
export const ICON_BOX_PRIMARY =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors duration-200';
export const ICON_BOX_COMPACT =
  'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors duration-200';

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
    dot: 'bg-teal-ink',
    badge: 'border-teal-ink/25 bg-teal-ink/10 text-teal-ink',
    icon: 'border-teal-ink bg-teal-ink text-surface',
    button:
      'border-teal-ink bg-teal-ink text-surface shadow-[0_6px_16px_-6px_color-mix(in_srgb,var(--emerald-ink)_45%,transparent)]',
    card:
      'border border-teal-ink bg-teal-ink text-surface shadow-[0_10px_26px_-10px_color-mix(in_srgb,var(--emerald-ink)_42%,transparent)] hover:bg-emerald-ink hover:border-emerald-ink hover:shadow-[0_14px_30px_-10px_color-mix(in_srgb,var(--emerald-ink)_52%,transparent)]',
    cardIcon: 'border-surface/20 bg-surface/12 text-surface',
    cardTitle: 'text-surface',
    cardChevron: 'text-surface/75',
    cardDescription: 'text-surface/80',
    cardStatus:
      'inline-flex items-center gap-1.5 rounded-full bg-peach px-3 py-0.5 text-xs font-bold text-emerald-ink',
    mobileCard:
      'border-teal-ink bg-teal-ink text-surface shadow-[0_8px_22px_-10px_color-mix(in_srgb,var(--emerald-ink)_45%,transparent)]',
    mobileIcon: 'border-surface/20 bg-surface/15 text-surface',
    mobileTitle: 'text-surface',
    mobileDescription: 'text-surface/80',
    mobileBadge: 'bg-peach text-emerald-ink',
    mapTile:
      'border-teal-ink bg-teal-ink text-surface shadow-[0_8px_20px_-8px_color-mix(in_srgb,var(--emerald-ink)_45%,transparent)]',
    spine: 'bg-teal-ink',
    edge: 'var(--teal-ink)',
    edgeDash: false,
  },
  in_progress: {
    label: 'In progress',
    text: 'text-teal-ink',
    dot: 'bg-mint ring-1 ring-teal-ink/40',
    badge: 'border-teal-ink/20 bg-mint/35 text-emerald-ink',
    icon: 'border-teal-ink/25 bg-mint/35 text-emerald-ink',
    button:
      'border-teal-ink bg-surface text-emerald-ink shadow-[0_8px_20px_-8px_color-mix(in_srgb,var(--teal-ink)_30%,transparent)]',
    card:
      'border-[1.5px] border-teal-ink bg-surface text-emerald-ink shadow-[0_10px_28px_-12px_color-mix(in_srgb,var(--teal-ink)_28%,transparent)] hover:border-emerald-ink hover:shadow-[0_16px_34px_-12px_color-mix(in_srgb,var(--teal-ink)_36%,transparent)]',
    cardIcon: 'border-teal-ink/20 bg-mint/35 text-emerald-ink',
    cardTitle: 'text-emerald-ink',
    cardChevron: 'text-teal-ink',
    cardDescription: 'text-foreground/70',
    cardStatus:
      'inline-flex items-center gap-1.5 rounded-full bg-teal-ink px-3 py-0.5 text-xs font-semibold text-background-soft',
    mobileCard:
      'border-[1.5px] border-teal-ink bg-surface text-emerald-ink shadow-[0_8px_22px_-10px_color-mix(in_srgb,var(--teal-ink)_25%,transparent)]',
    mobileIcon: 'border-teal-ink/20 bg-mint/35 text-emerald-ink',
    mobileTitle: 'text-emerald-ink',
    mobileDescription: 'text-foreground/70',
    mobileBadge: 'bg-mint/45 text-emerald-ink border border-teal-ink/15',
    mapTile:
      'border-2 border-teal-ink bg-surface text-emerald-ink shadow-[0_8px_20px_-8px_color-mix(in_srgb,var(--teal-ink)_28%,transparent)]',
    spine: 'bg-mint',
    edge: 'color-mix(in srgb, var(--teal-ink) 52%, var(--background))',
    edgeDash: false,
  },
  attention_required: {
    label: 'Action needed',
    text: 'text-foreground',
    dot: 'bg-peach',
    badge: 'border-peach bg-amber-soft/75 text-emerald-ink',
    icon: 'border-peach bg-amber-soft/70 text-emerald-ink',
    button:
      'border-peach bg-amber-soft/50 text-emerald-ink shadow-[0_8px_20px_-8px_color-mix(in_srgb,var(--peach)_55%,transparent)]',
    card:
      'border-[1.5px] border-peach bg-surface text-emerald-ink shadow-[0_10px_26px_-12px_color-mix(in_srgb,var(--peach)_55%,transparent)] hover:bg-cream hover:shadow-[0_14px_30px_-10px_color-mix(in_srgb,var(--peach)_65%,transparent)]',
    cardIcon: 'border-peach/70 bg-amber-soft/65 text-emerald-ink',
    cardTitle: 'text-emerald-ink',
    cardChevron: 'text-foreground/70',
    cardDescription: 'text-foreground/70',
    cardStatus:
      'inline-flex items-center gap-1.5 rounded-full border border-peach bg-amber-soft/75 px-3 py-0.5 text-xs font-semibold text-emerald-ink',
    mobileCard:
      'border-[1.5px] border-peach bg-surface text-emerald-ink shadow-[0_8px_20px_-10px_color-mix(in_srgb,var(--peach)_50%,transparent)]',
    mobileIcon: 'border-peach/70 bg-amber-soft/65 text-emerald-ink',
    mobileTitle: 'text-emerald-ink',
    mobileDescription: 'text-foreground/70',
    mobileBadge: 'border border-peach bg-amber-soft/75 text-emerald-ink',
    mapTile:
      'border-2 border-peach bg-amber-soft/50 text-emerald-ink shadow-[0_8px_20px_-8px_color-mix(in_srgb,var(--peach)_50%,transparent)]',
    spine: 'bg-peach',
    edge: 'var(--peach)',
    edgeDash: false,
  },
  pending: {
    label: 'Up next',
    text: 'text-foreground/60',
    dot: 'bg-foreground/30',
    badge: 'border-foreground/15 bg-background-soft text-foreground/65',
    icon: 'border-foreground/12 bg-background-soft text-foreground/50',
    button:
      'border-foreground/18 bg-surface text-foreground/55 shadow-[0_4px_12px_-6px_color-mix(in_srgb,var(--foreground)_14%,transparent)]',
    card:
      'border border-foreground/12 bg-surface/90 text-foreground/70 shadow-[0_4px_14px_-8px_color-mix(in_srgb,var(--foreground)_14%,transparent)] hover:border-teal-ink/40 hover:bg-surface hover:shadow-[0_10px_24px_-10px_color-mix(in_srgb,var(--foreground)_18%,transparent)]',
    cardIcon:
      'border-foreground/10 bg-background-soft text-foreground/55 group-hover:border-teal-ink/25 group-hover:text-teal-ink',
    cardTitle: 'text-foreground/85 group-hover:text-emerald-ink',
    cardChevron: 'text-foreground/35 group-hover:text-teal-ink',
    cardDescription: 'text-foreground/55',
    cardStatus:
      'inline-flex items-center gap-1.5 rounded-full border border-foreground/12 bg-background-soft px-3 py-0.5 text-xs font-medium text-foreground/60',
    mobileCard:
      'border-foreground/12 bg-surface/90 text-foreground/75 shadow-[0_2px_10px_-6px_color-mix(in_srgb,var(--foreground)_12%,transparent)]',
    mobileIcon: 'border-foreground/10 bg-background-soft text-foreground/55',
    mobileTitle: 'text-foreground/90',
    mobileDescription: 'text-foreground/55',
    mobileBadge: 'border border-foreground/12 bg-background-soft text-foreground/60',
    mapTile:
      'border border-foreground/18 bg-surface text-foreground/60 shadow-[0_4px_12px_-6px_color-mix(in_srgb,var(--foreground)_14%,transparent)]',
    spine: 'bg-foreground/20',
    edge: 'color-mix(in srgb, var(--foreground) 26%, transparent)',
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
