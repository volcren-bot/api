import type { ElysiaApp } from "$src/index"
import { createLimiter, ipRateLimit, reply } from "$lib/request"
import { auth } from "$lib/auth"
import { reportClient } from "$lib/launcher"
import { authResponses, ClientReportBody } from "$lib/types/collection"

const reportLimiter = createLimiter(5, "You're sending reports too fast. Try again in a minute.")

export default (app: ElysiaApp) =>
	app
		.use(ipRateLimit(app, 60))
		.use(auth)
		.post(
			"",
			async ({ caller, body, set }) =>
				reportLimiter(caller.id, set) ?? reply(await reportClient(caller, body)),
			{
				auth: true,
				body: ClientReportBody,
				detail: {
					tags: ["Feedback"],
					summary: "Report the client",
					description: `Files a bug report or feature request about the client (loader, injector or agent) that belongs to no run, such as an injection that failed. Testers and moderators see it. \`description\` is required (at most 2000 characters); \`log\` is the loader's log and \`agent_log\` the agent's (at most 256 KiB each, send the tail), \`snapshot\` the game state as JSON (at most 48 KiB) and \`diagnostics\` the versions and optionally the system info (at most 12 KiB). Accepts bodies up to 768 KiB. The attachments are deleted after 90 days.

Rate limit: 5 per minute per user, and the database accepts 5 new reports an hour per account across every kind of report.`,
					responses: authResponses({
						200: { description: "`{ report_id }`" },
						413: { description: "An attachment is over its size limit." },
						422: { description: "The body is invalid or too large for the database." },
						429: { description: "You are rate limited, or filed 5 new reports in the last hour." }
					})
				}
			}
		)
