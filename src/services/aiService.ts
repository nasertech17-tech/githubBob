import { Language } from '../types';

async function postAI<T>(endpoint: string, payload: Record<string, unknown>): Promise<T> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'AI service request failed.');
  }
  return data as T;
}

export async function requestCodeReview(params: {
  code: string;
  filename: string;
  language: string;
  locale: Language;
}): Promise<string> {
  const data = await postAI<{ review: string }>('/api/ai/review', params);
  return data.review;
}

export async function requestReadmeGeneration(params: {
  repoName: string;
  description: string;
  language: string;
  files: string[];
  locale: Language;
}): Promise<string> {
  const data = await postAI<{ markdown: string }>('/api/ai/readme', params);
  return data.markdown;
}

export async function requestCodeExplanation(params: {
  code: string;
  filename: string;
  mode: 'explain' | 'commit';
  locale: Language;
}): Promise<string> {
  const data = await postAI<{ result: string }>('/api/ai/explain', params);
  return data.result;
}

export async function requestIssueTriage(params: {
  title: string;
  body: string;
  locale: Language;
}): Promise<{ priority: 'low' | 'medium' | 'high'; labels: string[]; diagnosis: string }> {
  return postAI('/api/ai/triage', params);
}
