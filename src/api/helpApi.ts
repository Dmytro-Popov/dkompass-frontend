export type HelpLang = 'de' | 'en' | 'uk';

export interface HelpMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface HelpReply {
  reply: string;
  flows: { key: string; title: string }[];
  services: { _id: string; name: string }[];
}

export class HelpApiError extends Error {
  status: number;

  constructor(status: number) {
    super(`Help request failed (${status})`);
    this.name = 'HelpApiError';
    this.status = status;
  }
}

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5001'
).replace(/\/+$/, '');

export async function askHelp(
  message: string,
  lang: HelpLang,
  history: HelpMessage[],
): Promise<HelpReply> {
  const response = await fetch(`${API_BASE_URL}/api/help`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ message, lang, history }),
  });
  if (!response.ok) {
    throw new HelpApiError(response.status);
  }
  return (await response.json()) as HelpReply;
}
