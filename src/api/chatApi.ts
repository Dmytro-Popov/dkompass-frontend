export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatReply {
  reply: string;
  fetchedAt: string | null;
}

export type ChatLang = 'de' | 'en' | 'uk';

export class ChatApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ChatApiError';
    this.status = status;
  }
}

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5001'
).replace(/\/+$/, '');

async function requestChat(
  token: string,
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  headers.set('Authorization', `Bearer ${token}`);
  if (options.body) headers.set('Content-Type', 'application/json');

  const response = await fetch(`${API_BASE_URL}/api/chat${path}`, {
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
      // The error response had no JSON body, keep the default message.
    }
    throw new ChatApiError(response.status, message);
  }

  return response;
}

// Saved history of this user's chat for one service.
export async function fetchChatHistory(
  token: string,
  serviceId: string,
): Promise<ChatMessage[]> {
  const response = await requestChat(token, `/${encodeURIComponent(serviceId)}`);
  const body = (await response.json()) as { messages?: ChatMessage[] };
  return Array.isArray(body.messages) ? body.messages : [];
}

export async function sendChatMessage(
  token: string,
  body: { serviceId: string; lang: ChatLang; message?: string },
): Promise<ChatReply> {
  const response = await requestChat(token, '', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return (await response.json()) as ChatReply;
}

// The server answers 204 (no body).
export async function deleteChat(
  token: string,
  serviceId: string,
): Promise<void> {
  await requestChat(token, `/${encodeURIComponent(serviceId)}`, {
    method: 'DELETE',
  });
}
