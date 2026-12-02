# Lifetime: OpenAI model change

- Scope: existing Responses API only; set GPT-6.2 Astra as the shared default for chat (both streaming and non-streaming), nutrition (text/image), and care-plan generation (strict schema). Keep explicit model overrides and caller budgets.
- Credential decision: reuse the existing hosted configuration. Do not read, duplicate, or replace its key. The owner approved using that configuration.
- Compatibility: GPT-6.2 Astra accepts image input, text output and streaming. Keep the current low reasoning setting (none is not supported). Reusable instruction placement, multi-agent support, background completion, Flex, new storage or telemetry are outside this model-only change.
- Data handling: unchanged authentication, ownership, output contracts and `store: false`. Synthetic application-boundary tests intercept every provider request and do not spend model credits. A deployed configuration is not a successful authenticated model call.
- Official reference: https://developers.openai.com/api/docs/models/gpt-6.2-astra

- Validation: full test suite has a pre-existing Oura refresh-copy assertion; reproduced on the untouched preceding release. It is unrelated to the model paths and was not changed here.
