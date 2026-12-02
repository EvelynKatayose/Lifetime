# Lifetime

A mobile-first personal health companion that brings Oura records, meal tracking, mood journals, conversations, and daily care plans together.

**[Open the public interactive demo](https://evelyn-health-companion.siqicheng429.chatgpt.site/demo.html)**

[Open the private workspace (owner sign-in required)](https://evelyn-health-companion.siqicheng429.chatgpt.site/health-en.html)

The public demo is available without signing in and uses fictional data. Personal health records, saved conversations, and live model features remain restricted to the owner.

The previous hosting URL redirects to the canonical URL above. The registered Oura callback remains on the previous hostname for OAuth compatibility; origin validation accepts only these two explicit production origins plus same-origin loopback development.

## Public preview and private workspace

`/demo.html` is an anonymous interactive preview with clearly labeled fictional scores, a deterministic sample-serving nutrition calculator, and a local routine checklist. It does not call private APIs, wearable services or a model, and it does not persist data. It is not a live AI analysis. The root redirects anonymous/non-owner visitors here; the owner can still open the existing workspace. Before making hosting public, configure the server-only `HEALTH_APP_OWNER_EMAIL` to the verified owner's sign-in email. All health/model/MCP data operations call `identity()`, which rejects other signed-in users when this guard is configured. This prevents public visitors from viewing personal records or spending the owner's model quota. Keep the encryption key unchanged. `node tests/public-preview.test.cjs` checks the guard and preview interactions.

## Oura sync diagnostics

Sync errors now use allowlisted classifications (`missing_scopes`, `invalid_token`, and status-only fallbacks). Raw upstream titles, details, credentials and response bodies are never stored or displayed; parsing is bounded to 16 KiB. These classifications reflect the response, not a claim that reauthorization will fix an endpoint. A refresh-lock response is a temporary `refreshing` state: the remaining cascade stops, cached health data is retained, and retries are held for one minute. The existing foreground timer or a later manual refresh can retry. The UI names unresolved metrics, including failures outside the latest partial sync, instead of implying the whole app failed.

Run `node tests/oura-errors.test.cjs` and `node tests/sync.test.cjs`. This local diagnostic improvement does not change OAuth scopes or fix a provider-side Resilience access restriction. Production still requires a separately authorized deployment before it can capture classified errors.

## Choosing dates, times and durations

The private workspace uses scroll wheels for record dates, meal and journal times, workout dates, exercise durations, and between-set rest. Medication reminders retain their own inline hour/minute wheels. Settings change only after confirmation. The existing check-in, reminder, time-zone and storage behavior is unchanged. Workout rep counts can still be entered as text.

## Report coverage calendar (Milestone 3 iteration)

Morning, weekly and monthly reports now show a per-day record-presence calendar. Select a date to see whether a sleep score, readiness score, steps, a meal log and weight are available, then open that date in the data view. Missing values are not zeroes; actual zero steps remain recorded. Presence is not a health rating, a complete-day guarantee or a live-sync claim. The calendar does not force Oura uploads or ask users to fill every day. It uses the authenticated report payload with no extra requests or browser persistence. English and Chinese share the same component.

Validation: `node tests/report-coverage.test.cjs` and `node tests/reports.test.cjs`. These automated tests use synthetic fixtures, not participant results. The update is implemented locally; publication and live-account verification are separate steps.

## Interface languages

The **See your patterns** data view includes six selectable metrics, 7/30/90-day windows, a draggable daily cursor, an editable record date, and a prior-seven-day personal reference line when at least three prior dates are available. Selecting a day also updates the existing daily detail panels. The chat action only prepares a dated question; it never sends automatically. Missing calendar days break the chart line, and real zero values remain zero. `public/patterns.js` uses only already-authorized data in memory, with no requests or persistence of its own. Run `node tests/patterns.test.cjs` for bilingual interaction and calculation checks.

Open `/health.html` for Chinese or `/health-en.html` for English. The header language switch preserves the current view, and the browser remembers your choice. Both interfaces use the same authenticated account, database and conversation history. Saved personal text stays in its original language. New English-interface chat requests and meal analyses request English output.

English UI assets are generated from `public/health.html`, `public/health.js` and the reviewed dictionary in `scripts/english-translations.json`. Run `npm run ui:english` after changing copy. `npm run dev` and `npm run build` also regenerate them. The generator fails on untranslated Chinese UI strings. Do not edit generated `public/health-en.html` or `public/health-en.js` directly. Validate with `node tests/english.test.cjs` and `node tests/chat.test.cjs`.

Private Oura dashboard with encrypted per-user health records, date-based metric views, trends, cloud journal, editable personal context and a server-side OpenAI Responses chat endpoint.

## Runtime configuration

- `DATA_ENCRYPTION_KEY`: existing 32-byte AES-GCM key, managed as a Sites secret. Preserve it across deployments; rotating it requires data migration.
- `OPENAI_API_KEY`: missing until configured through the OpenAI Developers plugin workflow. Chat returns a clear 503 until available; it never simulates model replies.
- `OPENAI_MODEL`: optional, defaults to `gpt-6.2-astra` for chat, meal analysis, and weekly plans.

Oura credentials are entered by the signed-in owner on the private settings page, then encrypted in D1. Never commit secrets. No Oura authorization or production model calls are performed by automated tests.

## Validation

`node tests/oura.test.cjs`, `node tests/chat.test.cjs`, `node tests/dashboard.test.cjs`, `node tests/conversations.test.cjs`, and `npx tsc --noEmit`.

The model receives bounded recent records plus monthly numeric statistics, 40 journal entries, manual profile context, and the 48 most recent messages in the selected conversation. Conversation history is paginated, older legacy messages remain available, and each new conversation is isolated. Responses stream incrementally; incomplete stopped responses are not saved. Images are transient inputs and are not retained in chat history. High-resolution heart rate sync is limited to 7 days; daily datasets support 365 days. Background scheduling is not enabled.

---

# vinext-starter

## Health Care Agent: daily care workspace

The Summary page includes an iOS-inspired health control panel with an actual dated gradient score arc, seven-day scrubbing, metric switching, cloud-sync diagnostics and swipeable care cards. Open **My care** for medication schedules/check-ins, a saved seven-day meal and movement plan, and dated personal-baseline observations. Chinese and English share `public/care.js`; structural styling is in `public/care.css` and `public/controls.css`. `public/apple-ui.css` is the shared design system for every app section and sheet: on-device system fonts, semantic gradients, legible grouped cards, light/dark themes, glass navigation and accessibility fallbacks. `public/apple-ui.js` upgrades decorative icons without replacing form controls, sending requests, or storing data. The web UI is Apple-inspired, not native UIKit or an Apple product; it does not bundle Apple fonts or SF Symbols. Test with `node tests/apple-ui.test.cjs` as well as the existing functional tests.

Cycle Insights period history/phases/predictions are absent from Oura's current public API definition (`openapi-1.42.json`). The cycle calendar uses user-confirmed entries. The cycle source panel shows recognized explicit public period tags separately, including legacy tags when available; a tag is never silently treated as a confirmed menstrual start. Tag records use `start_day`, not the request-range start, and are refreshed alongside the cycle source panel. `lib/sync-overview.ts` separates API-check timestamps from actual measurement timestamps. This app cannot force Bluetooth syncing or a phone-to-cloud backup.

Medication schedules are user-entered. Browser reminders require notification permission and an open app. Calendar exports include explicit UTC alarms for the next 30 days, accounting for daylight-saving changes. The user must import the file and allow Calendar notifications; after changing or pausing a schedule, remove/update imported Calendar events too. There is no closed-app server push or continuous medical monitoring.

The plan endpoint uses the existing server-side OpenAI configuration. It validates dates, excluded ingredients, nutrition consistency, session limits and durations before saving. Completion checkmarks are separate from actual intake/exercise logs. Trend observations require enough recent dated records and never imply diagnosis or a medical all-clear. Plans, medication details and logs are encrypted and scoped by account in the appended `care_records` migration. Chat receives selected care records as context.

Run `node tests/care.test.cjs` and `node tests/care-ui.test.cjs` for the care workflow. The latter uses the existing ignored QA `linkedom` installation. Existing English/chat/dashboard tests remain applicable.

A clean full-stack starter running on [vinext](https://github.com/cloudflare/vinext), with optional Cloudflare D1 and Drizzle support.

## Prerequisites

- Node.js `>=22.13.0`
- Portable: Windows, macOS, or Linux; no Bash required
- Managed Linux: managed Linux runtime with Bash, `flock`, `curl`, `sha256sum`, and GNU `timeout`
- Git is required only for publishing

## Sites Lifecycle

The Sites initializer copies the shared starter and selects managed-linux only when `SITES_MANAGED_LINUX_CONTAINER=1`; otherwise it selects portable. It saves the selection only in ignored `.sites-runtime/execution-profile.json`. Both profiles copy/configure first, then use the plugin's separate `install-dependencies.mjs` step to measure installation independently. Edit source under `app/` and follow the Sites skill for installation, preview, builds, and publishing.

Run `node <plugin-root>/scripts/configure-execution-profile.mjs` only when the profile is unknown for the current checkout and environment. Profile changes do not alter tracked source or require reinstalling otherwise-valid dependencies; restart an existing preview to use the new selection. Do not commit or upload `.sites-runtime/`.

This starter does not use `wrangler.jsonc`.

`install:ci` runs `npm ci` once against the shared lockfile, disables parent-workspace discovery, and includes required dev/optional dependencies despite production/omit settings. Sharp defaults to prebuilt binaries unless explicitly configured otherwise. Do not overlap installers.

- **Portable:** Preserve host HOME, npm cache, registry, proxy, temporary paths, retry/concurrency settings, and lifecycle-script policy. Use `--prefer-offline --no-audit --no-fund`.
- **Managed Linux:** Use the existing project-local HOME/cache/tmp setup and Linux install lock, tarball preflight, and timeout. Restore the image-seeded npm cache only when its lockfile hash matches; retain network fallback. Builds keep their existing timeout. These helpers are not invoked by the portable profile.

`scripts/sites-env.mjs` preserves the caller's HOME, npm cache, proxy, XDG, and temporary-directory configuration while defaulting Wrangler and Miniflare state to the checkout. If npm reports an unwritable cache, select a writable path with `npm_config_cache` for that install. The `dev` and `start` scripts also keep Wrangler logs inside the checkout. Generated `.sites-runtime/` and `.wrangler/` directories are disposable and ignored by Git.

On portable, `npm run dev` uses `vinext dev` with HMR, starting at port 5173. Vinext records the running server in ignored `.vinext/` state, rejects an ordinary duplicate launch, and recovers stale state after a stopped process; exactly simultaneous starts can race. Pass `--port <port>` or `--hostname <host>` after `npm run dev --` when needed; keep portable previews on loopback.

For browser QA on managed Linux, use `sites-preview start`. The project's dev script runs Vite and accepts the supervisor's `--host 0.0.0.0 --port 4173 --strictPort` arguments. The internal browser uses `http://terminal.local:4173/`; it is not a user-facing URL. The supervisor owns the preview lifecycle. The ignored local profile survives the supervisor's cleared process environment.

The portable profile simulates ChatGPT sign-in only for loopback development requests. Visit `/signin-with-chatgpt?return_to=/` to sign in as `local_seedy` (`seedy@sites.test`, display name `Seedy`) and `/signout-with-chatgpt?return_to=/` to sign out. The development cookie preserves that identity across server restarts. Mock auth is disabled in the managed-linux profile and is not included in production builds; hosted authentication remains dispatch-owned.

The Worker uses `vinext/server/fetch-handler`, including Vinext's config-aware image handling. After building, `npm start` runs that Worker locally through Wrangler on `127.0.0.1`, sharing `.wrangler/state` with dev preview and local D1 migrations; it does not deploy the site or simulate sign-in. Use the URL printed by the server. Pass `npm start -- --port <port>` to select a different built-preview port.

Local previews use Miniflare's placeholder `Request.cf` metadata without a network lookup. Set `CLOUDFLARE_CF_FETCH_ENABLED=true` to opt into fetching preview metadata; this setting does not change hosted request metadata.

Local tool usage metrics are disabled by default. Set `WRANGLER_SEND_METRICS=true` to opt in.

## Included Shape

- edit site code under `app/`
- `app/chatgpt-auth.ts` provides optional dispatch-owned ChatGPT sign-in helpers
- `.openai/hosting.json` declares optional Sites D1 and R2 bindings
- `vite.config.ts` simulates declared bindings for local development
- `db/index.ts` reads the D1 binding from the Cloudflare Worker environment
- `db/schema.ts` starts intentionally empty
- `@cloudflare/workers-types` provides Worker types; `cloudflare-env.d.ts` declares optional `DB`/`BUCKET` bindings—update these declarations if binding names change
- `examples/d1/` contains an optional D1 example surface
- `drizzle.config.ts` supports local migration generation when needed

## Workspace Auth Headers

Signed-in visitors receive both `oai-authenticated-user-id` and `oai-authenticated-user-email`. Private Sites require every visitor to sign in; public Sites may also have anonymous visitors, for whom neither header is present.

The user ID is stable for the same user on the same Site and different across Sites. Use it as the durable user key; use email and name for display or contact purposes.

SIWC-authenticated workspace sites may also receive `oai-authenticated-user-full-name` when the user's SIWC profile has a non-empty `name` claim. The full-name value is percent-encoded UTF-8 and is accompanied by `oai-authenticated-user-full-name-encoding: percent-encoded-utf-8`.

Treat the full name as optional and fall back to email when it is absent:

```tsx
import { headers } from "next/headers";

export default async function Home() {
  const requestHeaders = await headers();
  const userId = requestHeaders.get("oai-authenticated-user-id");
  const email = requestHeaders.get("oai-authenticated-user-email");
  const encodedFullName = requestHeaders.get("oai-authenticated-user-full-name");
  const fullName =
    encodedFullName &&
    requestHeaders.get("oai-authenticated-user-full-name-encoding") ===
      "percent-encoded-utf-8"
      ? decodeURIComponent(encodedFullName)
      : null;

  const displayName = fullName ?? email;
  // ...
}
```

## Optional Dispatch-Owned ChatGPT Sign-In

Import the ready-to-use helpers from `app/chatgpt-auth.ts` when the site needs optional or required ChatGPT sign-in:

- Use `getChatGPTUser()` for optional signed-in UI.
- Use the returned `userId` as the stable user key for user-owned records; do not use email as a durable identifier.
- Use `requireChatGPTUser(returnTo)` for server-rendered pages that should send anonymous visitors through Sign in with ChatGPT.
- In a Server Component, start sign-in with `<a href={chatGPTSignInPath(returnTo)} target="_top">`. The auth helper module is server-only; do not import it into a Client Component.
- Do not use `fetch`, XHR, a client-side router, or a framework link that can prefetch the sign-in route. SIWC must start as a top-level navigation.
- Never request the AuthAPI authorization endpoint directly. The dispatch-owned `/signin-with-chatgpt` route must start the SIWC flow.
- Use `chatGPTSignOutPath(returnTo)` for browser sign-out links or actions.
- Pass a same-origin relative `returnTo` path for the destination after sign-in or sign-out. The helper validates and safely encodes it.
- Mark protected pages with `export const dynamic = "force-dynamic"` because they depend on per-request identity headers.

Dispatch owns `/signin-with-chatgpt`, `/signout-with-chatgpt`, `/callback`, the OAuth cookies, and identity header injection. Do not implement app routes for those reserved paths. Routes that do not import and call the helper remain anonymous-compatible.

SIWC establishes identity only; it does not prove workspace membership. Use the Sites hosting platform's access policy controls for workspace-wide restrictions, or enforce explicit server-side membership or allowlist checks.

Use SIWC for account pages, user-specific dashboards, saved records, and write actions tied to the current ChatGPT user. Leave public content anonymous.

## Local D1 migrations

For a D1-backed local preview, generate SQL with `npm run db:generate`. Build once through the Sites skill's build entrypoint (or `npm run build` for standalone use) to generate `dist/server/wrangler.json`, rebuilding if bindings change. From the project root, apply each pending migration in order:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_example.sql
```

Replace the filename with the pending migration and `DB` with your D1 binding name if different. Use `.wrangler/state`, not `.wrangler/state/v3`; Wrangler adds the versioned directories. Do not replay migrations already applied locally. This updates only the preview database; publishing applies production migrations separately.

## Diagnostic Commands

- `npm run install:ci`: perform the one locked dependency install
- `npm run dev`: start the Vite/Vinext development server
- `npm run build`: build the deployable Sites artifact
- `npm run start`: preview the built Worker locally with D1/R2 support
- `npm run db:generate`: generate Drizzle migrations after schema changes

When using the Sites plugin, follow its skill instructions for installation, builds, and publishing. These npm commands remain available for standalone use.

The portable build runs Vinext directly without a host `timeout` command. The managed-linux build uses `scripts/build-verified.sh` and its existing `SITES_BUILD_TIMEOUT` setting.

## Learn More

- [vinext Documentation](https://github.com/cloudflare/vinext)
- [Drizzle D1 Guide](https://orm.drizzle.team/docs/get-started/d1-new)


## Cycle and foreground updates

Cycle records are stored in the encrypted journal table using a separate per-user, per-day ID namespace. GET/POST/DELETE /api/cycle supports independent reading, updates and deletion; no database migration is needed. The chat context includes up to 180 cycle records and the latest timestamped heart-rate sample. Calendar predictions require three actual start dates and are suppressed for variable or unsupported intervals; no ovulation prediction is made.

Opening or returning to the app requests recent Oura data (7 days after the first sync). Manual sync retains the selected historical range. While visible, heart rate, daily stress and activity refresh every two minutes. Repeated foreground events are coalesced for 45 seconds, concurrent refreshes are blocked, and Oura Retry-After is honored. Pressure is presented as daily stress totals, never a real-time feed.

### Local conversational flow improvements (not deployed)
- Home offers an optional, session-only check-in (feeling, food/movement, available time). It prepares an editable chat draft; it neither sends automatically nor writes a health journal entry.
- Chat carries the viewed date, uses topic-aware follow-up drafts, and explicitly separates missing/current records, user reports, and uncompleted plans. Existing chat provider and privacy controls remain unchanged.
- Meal/workout plan pages offer targeted adaptation drafts without silently replacing the saved seven-day plan. Suggestions still require the existing configured model; no new API credentials were created.
- Synthetic UI/route tests do not establish clinical safety or model response quality. No live health-data prompt was sent for this change. Native browser QA was attempted but the browser detached; full authenticated UI and real response verification remain pending.
