# Volcren API

The service the Volcren launcher talks to. It sits between the launcher and the database, because the session, billing and stats functions are `service_role` only and the launcher can't hold that key.

Bun + [Elysia](https://elysiajs.com), with routes loaded from `src/routes/` by path. Interactive docs are served at `/docs`.

## Run

```sh
cp .env.example .env     # SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_KEY
bun install
bun run dev              # http://localhost:3000
```

| Command            | What it does                                   |
| ------------------ | ---------------------------------------------- |
| `bun run dev`      | Run with reload.                               |
| `bun run build`    | Bundle to `build/` (`bun run start` runs src). |
| `bun test`         | Unit tests.                                    |
| `bun run check`    | Type check.                                    |
| `bun run lint`     | Prettier and ESLint.                           |
| `bun run gentypes` | Regenerate `src/lib/types/supabase.ts`.        |

Optional: `HOST`, `PORT`, `DISCORD_ACHIEVEMENTS_WEBHOOK_URL` (see Achievements) and `CHECKER_DIR` (where the script checker keeps `luau-analyze`, each release's SDK and Linux injector, and its temporary runs; defaults to the system temp folder).

## Contract

Every endpoint except `GET /` takes `Authorization: Bearer <supabase access token>` and returns JSON. Errors are `{ "error": "message" }`.

| Status | Meaning                                                                             |
| ------ | ----------------------------------------------------------------------------------- |
| 401    | Token missing, invalid or expired: refresh it and retry once.                       |
| 402    | Not enough credits to start. Body has `required`.                                   |
| 403    | Banned or deleted account, or no access to the script.                              |
| 404    | No such session for this account (other people's sessions look the same).           |
| 409    | No live revision, or a share code that can't be used.                               |
| 410    | The share code has expired, or the session is older than 24 hours.                  |
| 413    | The body is over 64 KiB (768 KiB for a report), or an attachment is over its limit. |
| 422    | Missing or invalid header, param or body.                                           |
| 429    | Rate limited. `Retry-After` is in seconds.                                          |
| 502    | The script files couldn't be prepared. The session was ended, not billed.           |
| 503    | Achievement announcements aren't set up on this server.                             |

| Endpoint                                                       | Returns                                                                                                                                                                                                                                                                                      |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /`                                                        | `{ api_version }`. Public.                                                                                                                                                                                                                                                                   |
| `GET /launcher/me`                                             | `{ username, avatar_url, role, microcredits, min_balance_minutes, open_sessions, extra_session_fee, minutes_per_month, api_version }`                                                                                                                                                        |
| `GET /launcher/messages`                                       | `{ messages: [{ id, title, body, microcredits, created_at, read_at }], unread, unread_reports }`. The 50 newest, newest first; the website shows the same inbox and the balance already includes their `microcredits`. `unread_reports` counts the reports with something new. See Feedback. |
| `POST /launcher/messages/read`                                 | Body `{ up_to }`. `{ read }`. Marks unread messages up to that id read.                                                                                                                                                                                                                      |
| `GET /launcher/scripts?q=&category=&community=&offset=&limit=` | `{ scripts: [{ id, url, title, description, categories, stage, type, price, revision, updated_at, queueable, cover_url, can_access, community, granted, author, online }], more }`. Newest first, at most 200; `offset` and `limit` page through them and `more` says whether more follow.   |
| `GET /launcher/scripts/:id/manifest`                           | `{ revision, manifest }`. The live revision's `manifest.json`, or `null`. See Manifests.                                                                                                                                                                                                     |
| `GET /launcher/scripts/:id/content`                            | `{ content }`. The long text of the script's page, which the list leaves out.                                                                                                                                                                                                                |
| `GET /launcher/scripts/:id/quote`                              | `{ price, rank, fee, required, injector }`. What starting the script would cost the account now, and the client release its live revision runs on. See Sessions and Script checks.                                                                                                           |
| `POST /launcher/scripts/redeem`                                | Body `{ code }`. `{ script_id, url }`, or an error with a `reason`. See Community scripts.                                                                                                                                                                                                   |
| `DELETE /launcher/scripts/:id/grant`                           | `{ removed: true }`. Takes a granted script off the account.                                                                                                                                                                                                                                 |
| `POST /launcher/sessions`                                      | Body `{ script_id }`. `{ session_id, revision, price, rank, fee, injector, entry, files: [{ name, url }], key, heartbeat_seconds }`. URLs expire in 60 s. See Sessions.                                                                                                                      |
| `POST /launcher/sessions/:id/heartbeat`                        | Body `{ stats?: { experience, gold, minutes, custom? } }`. `{ alive, reason?, microcredits, charged_until, rank, fee, fee_charged, stats?: { accepted, reason? } }`                                                                                                                          |
| `POST /launcher/sessions/:id/achievements`                     | Body `{ kind: "level", skill, level, named }` or `{ kind: "drop", item_id, quantity, named }`. `{ delayed }`. See Achievements.                                                                                                                                                              |
| `POST /launcher/sessions/:id/end`                              | `{ charged }`. Safe to repeat.                                                                                                                                                                                                                                                               |
| `GET /launcher/sessions`                                       | `{ sessions: [{ session_id, script_id, title, url, revision, started_at, ended_at, score, scorable, bug_reported, feature_requested, bug_answered, feature_answered }] }`. The last 24 hours. See Feedback.                                                                                  |
| `POST /launcher/sessions/:id/score`                            | Body `{ score }` (1 to 10). `{ score }`.                                                                                                                                                                                                                                                     |
| `POST /launcher/sessions/:id/report`                           | Body `{ kind, target, description, log?, agent_log?, snapshot?, diagnostics?, settings? }`. `{ report_id }`.                                                                                                                                                                                 |
| `POST /launcher/reports`                                       | Body `{ kind, description, log?, agent_log?, snapshot?, diagnostics? }`. `{ report_id }`. A client report without a run.                                                                                                                                                                     |
| `POST /launcher/agent-sessions`                                | Body `{}`. `{ id, heartbeat_seconds }`. Free. See Agent sessions.                                                                                                                                                                                                                            |
| `POST /launcher/agent-sessions/:id/heartbeat`                  | Body `{}`. `{ ended }`.                                                                                                                                                                                                                                                                      |
| `POST /launcher/agent-sessions/:id/end`                        | Body `{}`. `{ ended: true }`. Safe to repeat.                                                                                                                                                                                                                                                |
| `POST /launcher/admin/impersonate`                             | Body `{ user }` (UUID or exact username). `{ username, access_token, refresh_token, expires_in }`. See Impersonation.                                                                                                                                                                        |
| `POST /scripts/:id/revisions/:revision/check`                  | No body. `{ passed, injector, problems: [{ file, line, column, message }] }`. Takes the author's or a moderator's access token, or the script's deploy token. See Script checks.                                                                                                             |

### Community scripts and share codes

A script is **official** when its author is a scripter or above and **community** otherwise (`community: true` in the list). The default list has the published official scripts, the community scripts the account wrote or was granted, and granted official scripts even when unpublished. `?community=true` lists every community script the account can see and needs the tester role (403 otherwise).

Community scripts are never premium and run for their author, tester+ and people holding a grant. A banned author's scripts disappear for everyone below moderator, and their running sessions end.

`POST /launcher/scripts/redeem` redeems a single-use share code (64 hex digits, whitespace and case are forgiven). The database marks the code used and adds the grant in one step, so a code can never work twice. A grant makes the script appear in the list with `granted: true`, and premium scripts run free. Failures: `invalid` (404), `expired` (410), `used`, `own` (the account wrote the script or made the code) and `already_access` (409, the code stays unused), `rate_limited` (429). The API allows 5 redemptions a minute per user and 10 per IP, and the database stops answering an account after 10 failed attempts an hour. `DELETE /launcher/scripts/:id/grant` removes the script again; the code stays used.

`api_version` is 3: launchers that read balances in credits of 0.01 cent and prices per minute would show and check the wrong amounts, so they are told to update.

### Manifests

A revision may carry a `manifest.json`, uploaded with its files and stored unencrypted, so a launcher can show the settings form and build queues before any session starts or is billed. It holds `settings` (the form spec), `queueable` (the loader's queue may run the revision), `goals` (`[{ id, label }]`, live counters a queue entry can stop at), `finish_grace_minutes` and `announcements` (`{ skills?, drops? }`, what the session may announce; see Achievements). The database checks only its shape; the launcher validates the form fields. `queueable` in the list is the live revision's value. A launcher caches a manifest by `revision` and fetches it again when the list shows a newer one.

### Sessions

Script files are stored encrypted (AES-256-GCM, see the database notes). `key` is the revision's key as 64 hex digits, or `null` for a revision published before encryption, whose files are plain. Each file is `nonce (12 bytes) || ciphertext || tag`, authenticated with `volcren:<script id>/<9-digit revision>/<file name>`. The key is only given to a started session and never logged.

Every amount is in **microcredits**: 1,000,000 = 1 CREDIT = 1 EUR. `price` is microcredits per hour, fixed when the session starts, and billed by the minute as a running total: after `n` minutes the script has cost `ceil(price * n / 60)`, so the first minute costs at least one microcredit and no session pays more than one microcredit over its exact cost. Send a heartbeat every `heartbeat_seconds`; the database ends a session after 5 minutes without one. When `alive` is false, `reason` is `insufficient_credits`, `timeout` or `stopped`, and the launcher must stop the script.

An account can have any number of sessions open, but every one past the oldest pays an **extra-session fee** on top of its price: `extra_session_fee` microcredits per 30 days of running (`minutes_per_month`, 43200), charged a whole microcredit at a time as it accrues. `rank` is a session's place among the account's open sessions by start time, 0 for the oldest, and is recomputed every minute: when the oldest ends, the next one stops paying. Tester+ pay no fee, and `GET /launcher/me` reports `extra_session_fee: 0` for them. The start and heartbeat answers carry the session's `rank` and `fee`; a launcher about to start a script asks `GET /launcher/scripts/:id/quote` and shows the instance's monthly cost as `price * minutes_per_month / 60 + fee`. The balance needed to start or keep running is `min_balance_minutes` of the price plus the fee for that time, each rounded up, so an extra instance of a free script needs at least a microcredit. A `402` on start carries the `required` balance. `GET /launcher/scripts/:id/quote` answers before anything starts, for a script the account can see: `price` is what the session would be charged, which is 0 for the author, a grant and tester+ whatever the listing says, so a launcher showing or comparing what a session costs must use this one, and `rank`, `fee` and `required` are those the session would get if it started now.

### Script checks

Every revision is type-checked against the SDK of the newest client release before it can go live, and each script's live revision that auto-forwards again whenever a newer release is published. The release is `latest.json` in the public `client` bucket: its `version` and `build` name the injector (registered through `register_injector` before the check), its `sdk` the zip the check unpacks and its `checker` the release's injector built for Linux. Both are downloaded once per release, verified against their sha256 and kept in `CHECKER_DIR`. The check decrypts the revision's `.luau` files in memory, writes them to a temporary folder whose `.luaurc` points `@volcren` at the SDK's modules, and runs `luau-analyze --mode=strict` and `injector check` on them, each with a 60 s limit, one check at a time. `injector check` compiles every file with the release's own Luau compiler and resolves every literal `require` the way that release's runtime does, which `luau-analyze` can't: it resolves aliases through the filesystem, so it accepts `@volcren//anvil`, which the injector refuses. Type, syntax, compile and require errors in the revision's own files count, and so does a file that doesn't start with `--!strict`; lint warnings don't. The result goes to the database through `record_check`, which `publish_version` requires. Publishing pins the revision to the release it passed, and the loader runs it with that release's `injector.exe`.

- **On upload**, the webapp calls `POST /scripts/:id/revisions/:revision/check` between uploading the files and publishing. `passed: false` means `publish_version` will refuse the revision; `502` means the check couldn't run and nothing was recorded.
- **On a new release**, the API reads `latest.json` every 5 minutes and checks each script's live revision whose `checked_injector` isn't the newest release and whose manifest doesn't turn `auto_forward` off, oldest check first, 200 a pass (`scripts.live_revisions_to_check`). A pass moves the revision's pin to the new release; a failure leaves it running on its pin. It runs only when `NODE_ENV` isn't `development`.
- **On request**, the author, a moderator or the deploy token can call the same endpoint on the live revision sessions run (any other live one answers `409`), and the website's revision history does so. It checks against the newest release and records the check as requested, so a pass moves the pin there even when the manifest turns `auto_forward` off; a failure leaves it on its pin.
- **Unsupported revisions**: a revision without a pin, or pinned to a release retired with `scripts.retire_injector`, marks its script broken, and `POST /launcher/sessions` refuses it with `409` until a new revision goes live.
- `luau-analyze` is the official luau-lang release `LUAU_VERSION` in `src/lib/checker.ts`, downloaded once and verified against its pinned sha256. Keep it on the version in the client's `sdk/luau/mise.toml` and `release.yml`, so the API checks scripts the way the SDK's lint and the loader do.

### Agent sessions

The scripts an agent writes and runs through the loader's MCP server are free, but the time they take is metered per account so that pricing can later be decided from data. They are never billed and need no balance. The loader starts an agent session for each run, heartbeats every `heartbeat_seconds` while it runs, and ends it when the run stops. Each heartbeat, and the end, adds the time since the previous one to the session's active seconds, capped at twice `heartbeat_seconds`, so a stalled loader is not counted past the cap. A session without a heartbeat for 5 minutes is ended by the same sweep as script sessions, without counting that gap. `ended: true` means the session was already over and the loader starts a new one. An account can have 8 open at once (`429` past that).

### Stats

Stats ride on the heartbeat and are optional. `experience` and `gold` are the gain since the previous heartbeat. The script's limits (`stats.limits`) are per minute of runtime, and a pair of 0 and 0 means no limit. The runtime a report can claim is the smaller of `minutes` and the time the server saw pass since the previous report, so a launcher can't claim more than really elapsed. A rejected report returns `stats.accepted: false` with a reason and does not end the session.

`custom` holds the deltas of the script's custom trackers (`stats.limits_custom`), in tracker order, and each has per-minute limits like the rest. The whole report is checked and stored by `stats.report_session` in one transaction, so a rejected report changes nothing.

### Achievements

A launcher announces a level-up or a drop of a running session to the official Discord achievements channel with `POST /launcher/sessions/:id/achievements`. The API writes the message itself and mentions only the script's author and, when `named` is true, the account (`allowed_mentions`), so nothing a launcher sends is posted as text. The channel's webhook is `DISCORD_ACHIEVEMENTS_WEBHOOK_URL` (an https Discord webhook URL); without it the endpoint answers `503`.

- **What is checked**: `stats.claim_achievement` (see the database notes) takes only an open session of the caller (`404`), whose revision's manifest lists the skill or the item under `announcements`, a level from the skill's minimum to 99 and above any this session already announced in it, and a drop that is untradeable or worth at least the minimum; past the hourly limit per account it answers `429`. Every refusal is `422` with the reason in `error`, and is routine: the launcher drops it quietly. A claim the database accepts is logged and counts even when Discord then fails (`502`, or only in the log for a delayed post).
- **Drop values**: the API prices a drop from the wiki's GE prices (`/mapping` and `/latest` of the prices API), cached in memory and fetched at most hourly (5 minutes after a failure, keeping the last good copy). A unit price is the mean of the latest high and low, or whichever there is, the same as the loader, and the value is the whole stack. A tradeable item without a price is refused. An item missing from the mapping is untradeable: its name comes from the wiki's item infobox (`api.php` bucket query, cached per id, an unknown id for an hour), it has no value, and its message leaves out "worth". Untradeable drops are how uniques such as pets and minigame rewards get announced, so a manifest should list only rare ones.
- The game event itself can't be proven, since the loader runs on the user's machine; the checks bound what a real session of the script could claim.
- **Privacy**: hiscore trackers record when each account levels, so a post naming a user with an exact level could be matched to their game account. An anonymous post (`named: false`, the loader's default) gives the exact level but no user and is sent at once. A named one gives only the skill below 99 and waits a random time up to an hour (`setTimeout`, answering `delayed: true`), so its timing matches many accounts. A post still waiting when the server restarts is lost, which is accepted.

### Feedback

Scores, bug reports and feature requests are internal. The script's author sees score aggregates, and the reporter, the author of the report's script, the assignee and tester+ see reports; testers move a misfiled report to the SDK or the client on the website. Scores and run reports are filed on a session of the caller that started or ended within the last 24 hours, which `GET /launcher/sessions` lists (newest first, at most 50) with the caller's current `score` of each script, whether the session is `scorable` and whether they sent a bug report and a feature request from it (`bug_reported`, `feature_requested`) and whether that has replies (`bug_answered`, `feature_answered`).

`POST /launcher/sessions/:id/score` keeps one score per account per script: scoring again replaces it and records the session. `POST /launcher/sessions/:id/report` takes the `kind` (`bug` or `feature`), the `target` (`script`, `sdk` or `client`), a `description` (2000 characters, required for a feature request), the script's `log` and the `agent_log` of the agent in the game client (256 KiB each, the loader sends the tail; an empty one is stored as none), a game state `snapshot` (48 KiB as JSON) `diagnostics` (12 KiB as JSON: versions, and system info when the user allows it) and the script `settings` the run used (12 KiB as JSON). A session has one report of each kind; sending again replaces it and keeps the target a tester gave it, but once it has replies on the website the new description joins them instead of replacing the first. Replies are read and written on the website only; `GET /launcher/messages` says how many reports have something new. `POST /launcher/reports` files a client report that belongs to no run, such as a failed injection, with the same fields except `target` and `settings`, its `log` being the loader's, and needs a description. Website reports and feature requests filed on the website go straight to the database. The API refuses bodies over 64 KiB by `Content-Length` except on the two report endpoints, which take up to 768 KiB, Bun's limit for the whole server. The database caps every column again, keeps 5 new reports an hour per account across both endpoints and the website, and clears the attachments after 90 days. Errors: `404` not the caller's session, `410` older than 24 hours, `413` an attachment over its limit, `422` a missing description, `429` too fast or 5 reports in the hour.

### Impersonation

`POST /launcher/admin/impersonate` lets an administrator's loader sign in as another user, like the website's admin page. The API records the login with `profiles.log_impersonation` before it creates the session, so a login that can't be recorded never happens, and the database refuses administrators as targets. The session comes from a magic link the API generates and redeems itself, so no email is sent; the loader keeps it in place of the administrator's own until it signs out.

### Webhooks

Contributor+ accounts add up to 5 webhooks on the website, and the API sends them what the database queues (see the database notes): `client_release` when a newly published release is registered, `script_check` when the check of one of their live revisions against a newer release finishes, and `ping` from the website's test button. Every 15 s the API claims up to 20 due deliveries at a time and POSTs each one, with one retry schedule and one auto-disable rule for everyone, both kept in the database. It runs only when `NODE_ENV` isn't `development`.

- **Body**, by the webhook's format. `volcren`: `{ id, event, created_at, data }`. `github_dispatch`: `{ event_type: "volcren.<event>", client_payload: <the volcren body> }`, so the URL can be GitHub's `repository_dispatch` endpoint with a fine-grained token as the bearer. `text`: `{ text }`, one sentence, for Slack-style and Claude routine endpoints. `discord`: `{ content, allowed_mentions: { parse: [] } }`, so a script title can't ping anyone.
- **Data**. `client_release`: `{ version, build, released_at, latest_url }`; `latest_url` is the public `latest.json`, whose `sdk` entry names the zip and its sha256. `script_check`: `{ script_id, title, url, revision, checked_injector, injector, passed, problem_count, problems }`, where `injector` is the release the revision runs on after the check and `problems` holds the first 10. `ping`: `{}`.
- **Headers**: `Content-Type: application/json`, `X-Volcren-Event`, `X-Volcren-Delivery` (the delivery id, the same on every retry, so receivers can drop duplicates), `X-Volcren-Timestamp` (Unix seconds) and `X-Volcren-Signature: sha256=<hex HMAC-SHA256 of "<timestamp>.<body>" under the webhook's signing secret>`, then `Authorization: Bearer <token>` when one is set and the custom headers.
- **Outcome**: a 2xx delivers; 408, 425, 429, 5xx, timeouts (10 s) and connection or DNS failures are retried; any other answer, including a redirect, which is never followed, fails at once.
- **SSRF**: the URL must be https with a host name. The API resolves it, refuses it if any address is private, loopback, link-local, CGNAT, multicast or reserved (IPv4-mapped and NAT64 forms included), and connects to the address it checked, with the host name as SNI and certificate name, so DNS can't be rebound between the check and the request. It re-checks the custom headers against the database's rules before sending.

### Referrals

`GET /launcher/me` first grants the account its referral gift through `payments.grant_referral_gift`, so a referred account gets it at its first loader sign-in and `microcredits` already includes it. The database pays it once and only to an eligible referral; if the call fails, the answer is still sent and the next `GET /launcher/me` tries again. Every other referral reward is paid by the database itself when sessions end and payments settle.

## Layout

| Path                    | Contents                                                                                                  |
| ----------------------- | --------------------------------------------------------------------------------------------------------- |
| `src/index.ts`          | Server, CORS, OpenAPI docs, error shape, route autoload.                                                  |
| `src/routes/`           | One file per route group. The path is the URL.                                                            |
| `src/lib/auth.ts`       | Token check, ban check, and the `auth: true` route macro that gives handlers the `caller`.                |
| `src/lib/request.ts`    | Client IP, rate and body limits, error refs, and the `Outcome` a lib function hands its route to `reply`. |
| `src/lib/launcher.ts`   | What the endpoints do: account, store listing, sessions, agent sessions, stats, feedback.                 |
| `src/lib/checker.ts`    | The script check: `luau-analyze`, SDK download, revision decryption, diagnostics.                         |
| `src/lib/sweep.ts`      | The periodic check of live revisions against a newer release, which moves their pins.                     |
| `src/lib/webhooks.ts`   | Webhook delivery: SSRF guard, body formats, signatures and the delivery loop.                             |
| `src/lib/supabase.ts`   | Admin, anon and per-user clients.                                                                         |
| `src/lib/validation.ts` | Runtime a report can claim.                                                                               |
| `src/lib/types/`        | Generated database types and request schemas.                                                             |

## Discord

Every push to `main` posts its commits, with each one's author, to this project's post in the Discord forum (`.github/workflows/notify.yml`). It needs the `DISCORD_WEBHOOK_URL` repository secret: the forum webhook's URL with `?thread_id=<post id>`.

## Known gaps

- `can_access` is asked of the database once per listed script (in batches), because the access rules live there. A single database function taking a list of ids would be cheaper.
- Revisions don't carry a file hash yet, so the launcher can't verify downloads beyond TLS.
