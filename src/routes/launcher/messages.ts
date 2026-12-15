import type { ElysiaApp } from "$src/index"
import { ipRateLimit, reply } from "$lib/request"
import { auth } from "$lib/auth"
import { listMessages, readMessages } from "$lib/launcher"
import { authResponses, ReadMessagesBody } from "$lib/types/collection"

export default (app: ElysiaApp) =>
	app
		.use(ipRateLimit(app, 60))
		.use(auth)
		.get("", async ({ caller }) => reply(await listMessages(caller)), {
			auth: true,
			detail: {
				tags: ["Account"],
				summary: "Messages",
				description:
					"The account's 50 newest messages from the VOLCREN team, newest first, and `unread`, how many of all its messages are unread. A message's `microcredits` were added to the balance when it was sent. The website shows the same inbox. `unread_reports` is how many bug reports and feature requests have something the account hasn't seen on the website. Rate limit: 60 requests per minute per IP.",
				responses: authResponses({ 200: { description: "`{ messages, unread, unread_reports }`" } })
			}
		})
		.post("read", async ({ caller, body }) => reply(await readMessages(caller, body.up_to)), {
			auth: true,
			body: ReadMessagesBody,
			detail: {
				tags: ["Account"],
				summary: "Mark messages read",
				description:
					"Marks the account's unread messages up to `up_to`, the newest one the inbox showed, read, so one that arrived since stays unread. Rate limit: 60 requests per minute per IP.",
				responses: authResponses({ 200: { description: "`{ read }`, how many were marked" } })
			}
		})
