// Claude API access, straight from the browser with the learner's own key.
// The key is stored on the device (and, when signed in, in the user's own Firestore doc) and is only sent to api.anthropic.com.
// The SDK itself lives in aiClient.ts and is loaded on first use, keeping the app quick to open.
import type { CoachPlan, LcReview, ProjectReview } from './aiSchemas';
import { dayKey, getApiKey, getState, update, useSecret } from './store';

export class AiError extends Error {}

// $ per million tokens (input, output) for the models offered in Settings.
const PRICES: Record<string, [number, number]> = {
  'claude-sonnet-5-5': [2, 10],
  'claude-opus-5-5': [4, 20],
  'claude-haiku-5-5': [0.1, 0.5],
};
export const priceFor = (model: string) => PRICES[model] ?? PRICES['claude-sonnet-5-5'];

/** Rough cost estimate before sending (≈4 characters per token). */
export function estimateCost(inputChars: number, outputTokens: number, model = getState().settings.model) {
  const [pin, pout] = priceFor(model);
  return ((inputChars / 4) * pin + outputTokens * pout) / 1_000_000;
}
export const formatCost = (usd: number) => (usd < 0.01 ? '<$0.01' : `$${usd.toFixed(2)}`);

export const hasKey = () => !!getApiKey();
/** Reactive version for components: updates when the key syncs in from another device. */
export const useHasKey = () => !!useSecret('anthropicKey');

export type ChatMessage = { role: 'user' | 'assistant'; content: string };

export interface StreamOptions {
  system: string;
  messages: ChatMessage[];
  onText?: (fullText: string) => void;
  signal?: AbortSignal;
  maxTokens?: number;
}

export type SchemaKinds = { lc: LcReview; project: ProjectReview; coach: CoachPlan };
export interface StructuredOptions<K extends keyof SchemaKinds> {
  kind: K;
  system: string;
  prompt: string;
  maxTokens?: number;
  signal?: AbortSignal;
}

/** Records spend for Profile → Claude AI. Returns the request's cost in USD. */
export function recordUsage(
  model: string,
  usage: { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null },
) {
  const [pin, pout] = priceFor(model);
  const input = usage.input_tokens + (usage.cache_creation_input_tokens ?? 0) * 1.25 + (usage.cache_read_input_tokens ?? 0) * 0.1;
  const cost = (input * pin + usage.output_tokens * pout) / 1_000_000;
  const month = dayKey().slice(0, 7);
  update((d) => {
    const m = d.aiUsage[month] ?? { requests: 0, cost: 0, at: 0 };
    d.aiUsage[month] = { requests: m.requests + 1, cost: m.cost + cost, at: Date.now() };
  });
  return cost;
}

export function requireKey(): string {
  const key = getApiKey();
  if (!key) throw new AiError('Add your Claude API key in Profile → Claude AI to use this.');
  return key;
}

/** Streams a text answer. Resolves with the full text and the cost of the request. */
export async function streamText(opts: StreamOptions): Promise<{ text: string; cost: number }> {
  requireKey();
  return (await import('./aiClient')).streamText(opts);
}

/** Asks for JSON matching one of the schemas in aiSchemas.ts (structured outputs). */
export async function structured<K extends keyof SchemaKinds>(opts: StructuredOptions<K>): Promise<{ data: SchemaKinds[K]; cost: number }> {
  requireKey();
  return (await import('./aiClient')).structured(opts);
}
