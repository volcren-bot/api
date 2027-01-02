import type { Caller } from "./auth"
import { databaseFailure, ok, serverError, type DatabaseError } from "./request"
import { asUser } from "./supabase"

const MESSAGES_LISTED = 50

export async function listMessages(caller: Caller) {
	const user = asUser(caller.token)
	const info = user.schema("info")
	const [list, unread, reports] = await Promise.all([
		info
			.from("messages")
			.select(
				"id, title, body, microcredits, created_at, read_at, conversation, closed_at, activity, replies:message_replies(id, from_team, body, created_at)"
			)
			.order("activity", { ascending: false })
			.order("id", { referencedTable: "message_replies", ascending: true })
			.limit(MESSAGES_LISTED),
		info.from("messages").select("id", { count: "exact", head: true }).is("read_at", null),
		user
			.schema("feedback")
			.from("report_unread")
			.select("report_id", { count: "exact", head: true })
	])
	if (list.error) return serverError("Failed to load your messages.", list.error)
	if (unread.error) return serverError("Failed to count your unread messages.", unread.error)
	if (reports.error) return serverError("Failed to count your unread reports.", reports.error)
	return ok({ messages: list.data, unread: unread.count ?? 0, unread_reports: reports.count ?? 0 })
}

export async function readMessages(caller: Caller, upTo: number) {
	const { data, error } = await asUser(caller.token)
		.schema("info")
		.rpc("read_messages", { p_up_to: upTo })
	if (error) return serverError("Failed to mark your messages read.", error)
	return ok({ read: data })
}

export const replyFailure = (error: DatabaseError) =>
	databaseFailure(error, "The reply couldn't be sent.", {
		P0002: [404, "This message takes no replies."],
		"55000": [409, "This conversation is closed."],
		"54000": [
			429,
			error.message === "this conversation is full"
				? "This conversation is full."
				: "You've sent 30 replies in the last 10 minutes. Try again later."
		],
		"42501": [403, "This account is banned."],
		"23514": [422, "Write a reply of up to 4000 characters."]
	})

export async function replyMessage(caller: Caller, messageId: number, body: string) {
	const { data, error } = await asUser(caller.token)
		.schema("info")
		.rpc("reply_message", { p_message: messageId, p_body: body })
	if (error) return replyFailure(error)
	return ok({ id: data })
}
