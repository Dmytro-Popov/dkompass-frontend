export type UserStepStatus = 'not_started' | 'in_progress' | 'completed';

// Set when a service was taken into work from a ready-made scenario (flow).
export interface StepFlow {
  key: string;
  order: number; // place in the user's route, from 1
  total: number; // number of services in the route
}

export interface ApiStepProgress {
  pvogId: string;
  status: 'in_progress' | 'completed';
  updatedAt: string | null;
  flow?: StepFlow | null;
}

export interface ApiUserProgress {
  completedSteps: string[];
  inProgressSteps: string[];
  steps: ApiStepProgress[];
  // Ticked documents, as "<service id>:<number of the document>".
  checkedDocuments: string[];
  // Situational documents the user confirmed apply to them, same key format.
  appliedDocuments: string[];
  lastSituationKey: string | null;
  lastCategoryKey: string | null;
  updatedAt: string | null;
}

export class ProgressApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ProgressApiError';
    this.status = status;
  }
}

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5001'
).replace(/\/+$/, '');

function normalizeProgressResponse(
  raw: Partial<ApiUserProgress> | null | undefined,
): ApiUserProgress {
  const completedSteps = Array.isArray(raw?.completedSteps)
    ? raw.completedSteps
    : [];
  const inProgressSteps = Array.isArray(raw?.inProgressSteps)
    ? raw.inProgressSteps
    : [];
  const steps = Array.isArray(raw?.steps) ? raw.steps : [];

  return {
    completedSteps,
    inProgressSteps,
    steps,
    checkedDocuments: Array.isArray(raw?.checkedDocuments)
      ? raw.checkedDocuments
      : [],
    appliedDocuments: Array.isArray(raw?.appliedDocuments)
      ? raw.appliedDocuments
      : [],
    lastSituationKey: raw?.lastSituationKey ?? null,
    lastCategoryKey: raw?.lastCategoryKey ?? null,
    updatedAt: raw?.updatedAt ?? null,
  };
}

async function requestProgress(
  token: string,
  path: string,
  options: RequestInit = {},
): Promise<ApiUserProgress> {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as { error?: string };
      if (typeof body?.error === 'string' && body.error.trim()) {
        message = body.error;
      }
    } catch {
      // Ignore JSON parse failures on error responses
    }
    throw new ProgressApiError(response.status, message);
  }

  const data = (await response.json()) as Partial<ApiUserProgress>;
  return normalizeProgressResponse(data);
}

export function fetchUserProgress(
  token: string,
  signal?: AbortSignal,
): Promise<ApiUserProgress> {
  return requestProgress(token, '/api/progress', {
    method: 'GET',
    signal,
  });
}

export function setStepStatus(
  token: string,
  pvogId: string,
  status: UserStepStatus,
  flow?: StepFlow,
): Promise<ApiUserProgress> {
  return requestProgress(
    token,
    `/api/progress/steps/${encodeURIComponent(pvogId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(flow ? { status, flow } : { status }),
    },
  );
}

// Ticks or unticks several documents at once (a click on a group ticks its sub-items).
export function setDocumentsChecked(
  token: string,
  pvogId: string,
  indexes: number[],
  checked: boolean,
): Promise<ApiUserProgress> {
  return requestProgress(token, '/api/progress/documents', {
    method: 'PATCH',
    body: JSON.stringify({ pvogId, indexes, checked }),
  });
}

// "This situational document applies to me" on or off.
export function setDocumentApplies(
  token: string,
  pvogId: string,
  index: number,
  applies: boolean,
): Promise<ApiUserProgress> {
  return requestProgress(token, '/api/progress/documents/applies', {
    method: 'PATCH',
    body: JSON.stringify({ pvogId, index, applies }),
  });
}

export function setStepCompleted(
  token: string,
  pvogId: string,
  completed: boolean,
): Promise<ApiUserProgress> {
  return setStepStatus(token, pvogId, completed ? 'completed' : 'not_started');
}

export function saveNavigationSelection(
  token: string,
  lastSituationKey: string | null,
  lastCategoryKey: string | null,
): Promise<ApiUserProgress> {
  return requestProgress(token, '/api/progress/navigation', {
    method: 'PATCH',
    body: JSON.stringify({ lastSituationKey, lastCategoryKey }),
  });
}
