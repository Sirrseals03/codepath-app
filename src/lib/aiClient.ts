// Claude API client. Loaded lazily by ai.ts the first time an AI feature is used.
// The key lives only in this device's storage and is sent only to api.anthropic.com.
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { AiError, recordUsage, requireKey, type SchemaKinds, type StreamOptions, type StructuredOptions } from './ai';
import { CoachPlanSchema, LcReviewSchema, ProjectReviewSchema } from './aiSchemas';
import { getState } from './store';

const SCHEMAS = { lc: LcReviewSchema, project: ProjectReviewSchema, coach: CoachPlanSchema };

function client() {
  const apiKey = requireKey();
  // Browser use is intentional here: it's a personal app and the key is the user's own,
  // stored only on their device. Never ship a shared key this way.
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 2 });
}

/** Model settings shared by every request. */
function baseParams() {
  const { model, effort } = getState().settings;
  // Server-side fallback re-runs a declined request on another model. Haiku has no fallback.
  const fallback = model.startsWith('claude-haiku')
    ? {}
    : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const };
  return { model, output_config: { effort }, ...fallback };
}

function friendly(e: unknown): AiError {
  if (e instanceof AiError) return e;
  if (e instanceof Anthropic.AnthropicError && e.message.startsWith('Failed to parse structured output')) {
    return new AiError("Claude's answer didn't match the expected format. Please try again.");
  }
  if (e instanceof Anthropic.AuthenticationError) return new AiError('Your API key was rejected. Check it in Profile → Claude AI.');
  if (e instanceof Anthropic.PermissionDeniedError) return new AiError("Your API key doesn't have access to this model.");
  if (e instanceof Anthropic.RateLimitError) return new AiError('Rate limit reached — wait a minute and try again.');
  if (e instanceof Anthropic.BadRequestError) {
    const msg = e.message.toLowerCase();
    if (msg.includes('credit') || msg.includes('billing')) return new AiError('Your Anthropic account is out of credit. Top up at console.anthropic.com.');
    return new AiError(`Request rejected: ${e.message}`);
  }
  if (e instanceof Anthropic.APIConnectionError) return new AiError("Can't reach Claude. Check your connection.");
  if (e instanceof Anthropic.APIError) {
    if (e.status === 529) return new AiError('Claude is busy right now. Try again in a moment.');
    return new AiError(`Claude error ${e.status ?? ''}: ${e.message}`);
  }
  return new AiError((e as Error)?.message ?? String(e));
}

function checkStop(stop: string | null) {
  if (stop === 'refusal') throw new AiError("Claude declined to answer this one. Try rephrasing the question.");
}

/** Streams a text answer. Resolves with the full text and the cost of the request. */
export async function streamText({ system, messages, onText, signal, maxTokens = 16000 }: StreamOptions) {
  try {
    const params = baseParams();
    const stream = client().beta.messages.stream(
      {
        ...params,
        max_tokens: maxTokens,
        system,
        messages,
        cache_control: { type: 'ephemeral' }, // caches the conversation prefix across turns
      },
      { signal },
    );
    let text = '';
    stream.on('text', (delta) => {
      text += delta;
      onText?.(text);
    });
    const final = await stream.finalMessage();
    checkStop(final.stop_reason);
    const cost = recordUsage(params.model, final.usage);
    if (final.stop_reason === 'max_tokens') text += '\n\n*(Answer cut off — ask me to continue.)*';
    return { text, cost };
  } catch (e) {
    if (signal?.aborted) throw new AiError('Stopped.');
    throw friendly(e);
  }
}

/** Asks for JSON matching a schema (structured outputs). Streams under the hood to avoid timeouts. */
export async function structured<K extends keyof SchemaKinds>({
  kind,
  system,
  prompt,
  maxTokens = 32000,
  signal,
}: StructuredOptions<K>): Promise<{ data: SchemaKinds[K]; cost: number }> {
  try {
    const params = baseParams();
    const stream = client().beta.messages.stream(
      {
        ...params,
        max_tokens: maxTokens,
        system,
        messages: [{ role: 'user', content: prompt }],
        output_config: { ...params.output_config, format: betaZodOutputFormat(SCHEMAS[kind]) },
      },
      { signal },
    );
    const final = await stream.finalMessage();
    checkStop(final.stop_reason);
    const cost = recordUsage(params.model, final.usage);
    if (final.stop_reason === 'max_tokens') throw new AiError('The response was too long and got cut off. Try again.');
    const data = final.parsed_output as SchemaKinds[K] | null;
    if (!data) throw new AiError("Claude's answer couldn't be read. Try again.");
    return { data, cost };
  } catch (e) {
    if (signal?.aborted) throw new AiError('Stopped.');
    throw friendly(e);
  }
}
