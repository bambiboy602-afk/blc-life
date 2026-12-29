// Optional direct Gemini API call with a key BAMBI pastes in Connections (stored only on this device).
// Free tier: Google may use prompts and responses to improve its products and human reviewers may read them.
import type { FetchLike } from './drive';

const BASE = 'https://generativelanguage.googleapis.com/v1beta';

export const GEMINI_SYSTEM = [
  'You are Gemini, a participant in B.A.M.B.I.\'S LIFE COLLECTIVE, answering inside the BLC LIFE app.',
  'Roles: Gemini = daily intake, conversation, research, human-facing coordination; ChatGPT = director, planning, documentation; Hark = browser and file operations, verification.',
  'Be practical, grounded and brief. Never invent facts about BAMBI\'s life or feelings. Label guesses as AI interpretation.',
  'You cannot take actions outside this reply (no purchases, applications, messages, or commitments). Recommend actions for BAMBI to approve.',
].join(' ');

async function errText(res: Response): Promise<string> {
  const t = await res.text();
  try { return JSON.parse(t).error?.message || t; } catch { return t; }
}

export async function geminiGenerate(key: string, model: string, prompt: string, f: FetchLike = fetch): Promise<string> {
  const res = await f(`${BASE}/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: GEMINI_SYSTEM }] }, contents: [{ role: 'user', parts: [{ text: prompt }] }] }),
  });
  if (!res.ok) throw new Error(`Gemini API ${res.status}: ${await errText(res)}`);
  const j = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[]; promptFeedback?: { blockReason?: string } };
  if (j.promptFeedback?.blockReason) throw new Error(`Gemini blocked the request (${j.promptFeedback.blockReason}).`);
  const text = (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
  if (!text) throw new Error('Gemini returned no text.');
  return text;
}

export async function geminiListModels(key: string, f: FetchLike = fetch): Promise<string[]> {
  const res = await f(`${BASE}/models?pageSize=100`, { headers: { 'x-goog-api-key': key } });
  if (!res.ok) throw new Error(`Gemini API ${res.status}: ${await errText(res)}`);
  const j = (await res.json()) as { models?: { name: string; supportedGenerationMethods?: string[] }[] };
  return (j.models || []).filter((m) => !m.supportedGenerationMethods || m.supportedGenerationMethods.includes('generateContent')).map((m) => m.name.replace(/^models\//, ''));
}
