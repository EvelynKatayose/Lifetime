/** Shared, explicitly pinned family default for Lifetime Responses API calls. */
export const DEFAULT_OPENAI_MODEL = 'gpt-6.2-astra';

export function resolveOpenAIModel(configured?: string): string {
  return configured?.trim() || DEFAULT_OPENAI_MODEL;
}
