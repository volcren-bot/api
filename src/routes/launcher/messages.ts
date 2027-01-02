import { Elysia } from "elysia"
import { ipRateLimit, reply } from "$lib/request"
import { auth } from "$lib/auth"
import { listMessages, readMessages, replyMessage } from "$lib/messages"
import {
	authResponses,
	MessageParams,
	MessageReplyBody,
	ReadMessagesBody
} from "$lib/types/collection"

export const messages = new Elysia({ prefix: "/launcher/messages" })
	.use(ipRateLimit(60))
	.use(auth)
	.get("", async ({ caller }) => reply(await listMessages(caller)), {
		auth: true,
		detail: {
			tags: ["Account"],
			summary: "Messages",
			description:
				"The account's 50 messages from the VOLCREN team with the newest activity, highest `activity` first, each with its `replies` oldest first, and `unread`, how many of all its messages are unread. `activity` grows when a message is sent and on every reply, and an answer from the team makes a message unread again. A message with `conversation` takes replies until `closed_at` is set; a reply's `from_team` says who wrote it. A message's `microcredits` were added to the balance when it was sent. The website shows the same inbox. `unread_reports` is how many bug reports and feature requests have something the account hasn't seen on the website. Rate limit: 60 requests per minute per IP.",
			responses: authResponses({
				200: {
					description:
						"`{ messages: [{ id, title, body, microcredits, created_at, read_at, conversation, closed_at, activity, replies: [{ id, from_team, body, created_at }] }], unread, unread_reports }`"
				}
			})
		}
	})
	.post("read", async ({ caller, body }) => reply(await readMessages(caller, body.up_to)), {
		auth: true,
		body: ReadMessagesBody,
		detail: {
			tags: ["Account"],
			summary: "Mark messages read",
			description:
				"Marks the account's unread messages whose `activity` is up to `up_to`, the highest the inbox showed, read, so one sent or answered since stays unread. Rate limit: 60 requests per minute per IP.",
			responses: authResponses({ 200: { description: "`{ read }`, how many were marked" } })
		}
	})
	.post(
		":id/replies",
		async ({ caller, params: { id }, body }) => reply(await replyMessage(caller, id, body.body)),
		{
			auth: true,
			params: MessageParams,
			body: MessageReplyBody,
			detail: {
				tags: ["Account"],
				summary: "Reply to a message",
				description:
					"Adds a reply to a message of the account's that has `conversation` and isn't closed. The team member who sent it is notified on the website. Rate limit: 60 requests per minute per IP, and the database's 30 replies in 10 minutes per account and 200 replies per conversation.",
				responses: authResponses({
					200: { description: "`{ id }` of the new reply" },
					403: { description: "The account is banned." },
					404: { description: "No such message for this account, or it takes no replies." },
					409: { description: "The conversation is closed." },
					422: { description: "The reply is empty." },
					429: { description: "Too many replies, or the conversation is full." }
				})
			}
		}
	)
