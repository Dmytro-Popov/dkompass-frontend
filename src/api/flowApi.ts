export type FlowLang = 'de' | 'en' | 'uk';

export interface FlowStepOption {
  to: string;
  // The answer the user picks. null when there is only one way forward.
  condition: string | null;
}

export interface FlowStep {
  id: string;
  kind: 'question' | 'action' | 'end';
  title: string;
  text: string;
  // _id of the service this step is based on (the map opens its card).
  serviceId: string | null;
  fetchedAt: string | null;
  sourceUrls: string[];
  verifiedAt: string | null;
  next: FlowStepOption[];
}

export interface Flow {
  key: string;
  categoryKey: string | null;
  title: string;
  description: string;
  startStepId: string;
  lang: FlowLang;
  aiTranslated: boolean;
  steps: FlowStep[];
}

export interface FlowSummary {
  key: string;
  categoryKey: string | null;
  title: string;
  description: string;
}

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5001'
).replace(/\/+$/, '');

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}/api/flows${path}`, {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }
  return (await response.json()) as T;
}

export async function fetchFlowList(lang: FlowLang): Promise<FlowSummary[]> {
  const body = await getJson<{ flows: FlowSummary[] }>(`?lang=${lang}`);
  return body.flows;
}

export function fetchFlow(key: string, lang: FlowLang): Promise<Flow> {
  return getJson<Flow>(`/${encodeURIComponent(key)}?lang=${lang}`);
}
