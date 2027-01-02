import { Elysia } from "elysia"
import { cors } from "@elysiajs/cors"
import openapi from "@elysiajs/openapi"
import { bodyTooLarge, getClientIP, REPORT_BODY_BYTES } from "$lib/request"
import { startSweeps } from "$lib/sweep"
import { startDeliveries } from "$lib/webhooks"
import { admin } from "./routes/launcher/admin"
import { agentSessions } from "./routes/launcher/agent-sessions"
import { me } from "./routes/launcher/me"
import { messages } from "./routes/launcher/messages"
import { reports } from "./routes/launcher/reports"
import { scripts } from "./routes/launcher/scripts"
import { sessions } from "./routes/launcher/sessions"
import { root } from "./routes/root"
import { revisions } from "./routes/scripts"

const IDLE_TIMEOUT_SECONDS = 180
const FAVICON_URL = "https://volcren.com/favicon.ico"

const app = new Elysia()

app.onAfterResponse((response) => {
	const { request, path, set, server } = response
	if (/^\/docs(\/json)?\/?$/.test(path)) return

	const ip = getClientIP(request, server)
	const userAgent = request.headers.get("user-agent")
	const timestamp = new Date().toISOString().replace("T", " ").replace("Z", "")

	console.log(`[${timestamp}]: [${set.status}] ${userAgent} ${ip} - ${request.method} ${path}`)
})

app.onRequest(({ request, set }) => {
	if (bodyTooLarge(request)) {
		set.status = 413
		return { error: "Request body too large." }
	}
})

app.onError(({ code, error, set }) => {
	if (code === "VALIDATION") {
		set.status = 422
		const custom = error.customError
		return {
			error: typeof custom === "string" ? custom : (error.all[0]?.summary ?? "Invalid request.")
		}
	}
	if (code === "NOT_FOUND") {
		set.status = 404
		return { error: "Not found." }
	}
})

app.use(cors())

app.get("/favicon.ico", ({ redirect }) => redirect(FAVICON_URL, 301), { detail: { hide: true } })

app.use(
	openapi({
		documentation: {
			info: {
				title: "Volcren API Documentation",
				version: "0.1.0",
				description: `The API the Volcren launcher talks to: sessions, billing heartbeats, script files and stats.

## Authentication
Every endpoint except \`/\` needs the access token of a Volcren (Supabase) session:
- \`Authorization: Bearer <access_token>\`

A \`401\` means the token is missing, invalid or expired: refresh it and retry once. A \`403\` means the account is banned or deleted.

## Rate limits
Rate limits apply per IP, and some per user or session (see each endpoint).
When you're rate limited, you get a \`429\` with a \`Retry-After\` header (seconds).

## Errors
Errors return JSON: \`{ "error": "message" }\`. Server errors include a \`(ref: xxxxxxxx)\` ID in the message.
Requests with missing or invalid headers, params or body return \`422\`.`
			},
			tags: [
				{ name: "General", description: "Public API information" },
				{ name: "Account", description: "The signed in account" },
				{ name: "Scripts", description: "The script store" },
				{ name: "Sessions", description: "Running scripts: start, heartbeat, end, stats" },
				{
					name: "Agent sessions",
					description: "Metering of free agent runs from the loader's MCP server"
				},
				{ name: "Feedback", description: "Internal script scores and bug reports" },
				{ name: "Revisions", description: "Type checks of script revisions" },
				{ name: "Admin", description: "Administrator tools" }
			],
			components: {
				securitySchemes: {
					bearerAuth: {
						type: "http",
						scheme: "bearer",
						description: "Supabase access token of a Volcren session."
					}
				}
			}
		},
		path: "/docs"
	})
)

app
	.use(root)
	.use(me)
	.use(messages)
	.use(scripts)
	.use(sessions)
	.use(agentSessions)
	.use(reports)
	.use(admin)
	.use(revisions)

app.listen({
	hostname: process.env.HOST ?? "0.0.0.0",
	port: process.env.PORT ?? 3000,
	maxRequestBodySize: REPORT_BODY_BYTES,
	idleTimeout: IDLE_TIMEOUT_SECONDS
})

if (process.env.NODE_ENV !== "development") {
	startSweeps()
	startDeliveries()
}

console.log(`volcren-api is running at ${app.server!.url}, docs at ${app.server!.url}docs`)
