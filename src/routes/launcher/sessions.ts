import { Elysia } from "elysia"
import { createLimiter, ipRateLimit, reply } from "$lib/request"
import { auth } from "$lib/auth"
import { announce } from "$lib/achievements"
import { recentSessions, reportSession, scoreSession } from "$lib/feedback"
import { endSession, heartbeat, startSession } from "$lib/sessions"
import {
	AchievementBody,
	authResponses,
	HeartbeatBody,
	ReportBody,
	ScoreBody,
	StartBody,
	UuidParams
} from "$lib/types/collection"

const startLimiter = createLimiter(10, "You're starting sessions too fast. Try again in a minute.")
const heartbeatLimiter = createLimiter(4, "Too many heartbeats for this session.")
const scoreLimiter = createLimiter(20, "You're scoring too fast. Try again in a minute.")
const reportLimiter = createLimiter(5, "You're sending reports too fast. Try again in a minute.")
const achievementLimiter = createLimiter(
	30,
	"You're sending achievements too fast. Try again in a minute."
)

export const sessions = new Elysia({ prefix: "/launcher/sessions" })
	.use(ipRateLimit(60))
	.use(auth)
	.post(
		"",
		async ({ caller, body, set }) =>
			startLimiter(caller.id, set) ?? reply(await startSession(caller, body.script_id)),
		{
			auth: true,
			body: StartBody,
			detail: {
				tags: ["Sessions"],
				summary: "Start a session",
				description: `Starts a usage session for a script and returns the live revision with short-lived signed URLs for its files. \`price\` is microcredits per hour, fixed for the whole session and billed by the minute as a running total rounded up to a whole microcredit. \`rank\` is how many sessions the account already had open and \`fee\` the microcredits per 30 days this one accrues on top of the price at that rank (0 for the first session and for tester+). Send a heartbeat every \`heartbeat_seconds\`, and end the session when the script stops.

Rate limit: 10 starts per minute per user.`,
				responses: authResponses({
					200: {
						description:
							"`{ session_id, revision, price, rank, fee, injector, entry, files: [{ name, url }], key, heartbeat_seconds }`. The URLs expire in 60 s."
					},
					402: { description: "Not enough CREDIT. Includes `required`, the balance needed." },
					403: { description: "No access to this script, or the account is banned." },
					409: {
						description: "The script has no live revision, or it runs on a retired client release."
					},
					502: { description: "The script files couldn't be prepared. Nothing was billed." }
				})
			}
		}
	)
	.post(
		":id/heartbeat",
		async ({ caller, params: { id }, body, set }) =>
			heartbeatLimiter(id, set) ?? reply(await heartbeat(caller, id, body?.stats)),
		{
			auth: true,
			params: UuidParams,
			body: HeartbeatBody,
			detail: {
				tags: ["Sessions"],
				summary: "Session heartbeat",
				description: `Keeps the session alive and bills the minutes that passed. If \`alive\` is false the session is over and \`reason\` says why: \`insufficient_credits\`, \`timeout\` or \`stopped\`; stop the script. \`rank\` and \`fee\` are the session's place among the account's open sessions right now and the extra-session fee it accrues there (microcredits per 30 days), \`fee_charged\` the fee microcredits it has paid so far. \`microcredits\` is the balance after the charge.

Optionally reports the stats gained since the last heartbeat. Limits are per minute of runtime, and the runtime a report can claim is capped by the time that really passed. A rejected report doesn't end the session: the answer has \`stats.accepted: false\` and a reason.

Rate limit: 4 per minute per session.`,
				responses: authResponses({
					200: {
						description:
							"`{ alive, reason?, microcredits, charged_until, rank?, fee?, fee_charged?, stats?: { accepted, reason? } }`"
					},
					404: { description: "No such session for this account." }
				})
			}
		}
	)
	.post(
		":id/achievements",
		async ({ caller, params: { id }, body, set }) =>
			achievementLimiter(caller.id, set) ?? reply(await announce(caller, id, body)),
		{
			auth: true,
			params: UuidParams,
			body: AchievementBody,
			detail: {
				tags: ["Sessions"],
				summary: "Announce an achievement",
				description: `Posts a level-up or a drop of the session's run to the official Discord achievements channel, mentioning the script's author and never the account. The server checks what it can: the session must be the account's own and still open, its revision's manifest must list the skill or the item under \`announcements\`, a level must be from the skill's minimum (80 unless set otherwise) to 99 and higher than any this session already announced in that skill, and a drop listed under \`drops\` must have a whole stack, priced by the server from the wiki's GE prices, worth at least the minimum (1M gp unless set otherwise); one under \`uniques\` is announced at any value. The message is written by the server; nothing the loader sends is posted as text. A refusal is normal (a level under the minimum, a cheap drop) and the loader should drop it quietly.

Rate limit: 30 per minute per user, and the database accepts 10 announcements an hour per account.`,
				responses: authResponses({
					200: { description: "`{ announced: true }`" },
					404: { description: "No open session of this account." },
					422: {
						description: "The body is invalid, or the achievement was refused; `error` says why."
					},
					429: { description: "You are rate limited, or announced the hourly limit already." },
					502: {
						description:
							"The item prices, the wiki or Discord couldn't be reached. A claim the database accepted still counts."
					},
					503: { description: "Announcements aren't set up on this server." }
				})
			}
		}
	)
	.post(":id/end", async ({ caller, params: { id } }) => reply(await endSession(caller, id)), {
		auth: true,
		params: UuidParams,
		detail: {
			tags: ["Sessions"],
			summary: "End a session",
			description:
				"Ends the session and bills the started minutes. Safe to call again on a session that already ended.",
			responses: authResponses({
				200: { description: "`{ charged }`, the microcredits charged by this call" },
				404: { description: "No such session for this account." }
			})
		}
	})
	.get("", async ({ caller }) => reply(await recentSessions(caller)), {
		auth: true,
		detail: {
			tags: ["Feedback"],
			summary: "Recent sessions",
			description: `The account's sessions that started or ended in the last 24 hours, newest first (at most 50): the ones that can be scored or reported. Each carries the script's title and url, the revision, \`started_at\`, \`ended_at\` (null while running), the account's current \`score\` of the script (null when unscored), whether the session has run the hour it needs to be \`scorable\`, and whether the account has sent a bug report (\`bug_reported\`) and a feature request (\`feature_requested\`) from it and whether those have replies (\`bug_answered\`, \`feature_answered\`).`,
			responses: authResponses({
				200: {
					description:
						"`{ sessions: [{ session_id, script_id, title, url, revision, started_at, ended_at, score, scorable, bug_reported, feature_requested, bug_answered, feature_answered }] }`"
				}
			})
		}
	})
	.post(
		":id/score",
		async ({ caller, params: { id }, body, set }) =>
			scoreLimiter(caller.id, set) ?? reply(await scoreSession(caller, id, body.score)),
		{
			auth: true,
			params: UuidParams,
			body: ScoreBody,
			detail: {
				tags: ["Feedback"],
				summary: "Score a script",
				description: `Scores the session's script from 1 to 10. An account has one score per script: scoring again replaces it and records the session it was given on. The session must be the account's own, have started or ended within the last 24 hours and have billed at least 60 minutes. Scores are internal: the author sees aggregates, moderators the rest.

Rate limit: 20 per minute per user.`,
				responses: authResponses({
					200: { description: "`{ score }`" },
					404: { description: "No such session for this account." },
					409: { description: "The session has billed under an hour." },
					410: { description: "The session is older than 24 hours." },
					422: { description: "The score is not 1 to 10." }
				})
			}
		}
	)
	.post(
		":id/report",
		async ({ caller, params: { id }, body, set }) =>
			reportLimiter(caller.id, set) ?? reply(await reportSession(caller, id, body)),
		{
			auth: true,
			params: UuidParams,
			body: ReportBody,
			detail: {
				tags: ["Feedback"],
				summary: "Report a run",
				description: `Files the session's bug report or feature request (\`kind\`) about its script, the SDK or the client (\`target\`). The reporter, the script's author, the assignee and tester+ see it. A session has one of each kind: sending again replaces its description and attachments and keeps its status, assignee and target, which a tester may have changed. \`description\` is at most 2000 characters and only a bug report may leave it empty; \`log\` is the script's log and \`agent_log\` the agent's (at most 256 KiB each, send the tail), \`snapshot\` the game state as JSON (at most 48 KiB), \`diagnostics\` the versions and optionally the system info (at most 12 KiB) and \`settings\` the script settings the run used (at most 12 KiB). Accepts bodies up to 768 KiB. The session must be the account's own and have started or ended within the last 24 hours. The attachments are deleted after 90 days.

Rate limit: 5 per minute per user, and the database accepts 5 new reports an hour per account across every kind of report; replacing one doesn't count.`,
				responses: authResponses({
					200: { description: "`{ report_id }`" },
					404: { description: "No such session for this account." },
					410: { description: "The session is older than 24 hours." },
					413: { description: "An attachment is over its size limit." },
					422: {
						description:
							"The body is invalid, too large for the database, or a feature request has no description."
					},
					429: { description: "You are rate limited, or filed 5 new reports in the last hour." }
				})
			}
		}
	)
