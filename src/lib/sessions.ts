import { getMicrocredits } from "./account"
import type { Caller } from "./auth"
import {
	databaseFailure,
	fail,
	logError,
	ok,
	serverError,
	type DatabaseError,
	type Outcome
} from "./request"
import { revisionKey, signedFiles } from "./storage"
import { sessionQuote } from "./store"
import { payments, stats } from "./supabase"
import type { StatsPayload } from "./types/collection"
import { reportedMinutes } from "./validation"

export const HEARTBEAT_SECONDS = 60
const REPORT_FORGOTTEN_MS = 10 * 60 * 1000

const reportedAt = new Map<string, number>()

setInterval(() => {
	const cutoff = Date.now() - REPORT_FORGOTTEN_MS
	for (const [id, at] of reportedAt) if (at < cutoff) reportedAt.delete(id)
}, REPORT_FORGOTTEN_MS / 2).unref()

const stopSession = (sessionId: string) =>
	payments.rpc("end_session", { p_session: sessionId, p_reason: "stopped" })

const NOT_ENOUGH_CREDIT = { code: 402, error: "Not enough CREDIT to start this script." } as const

export function startFailure(error: DatabaseError) {
	if (error.message?.includes("no live revision"))
		return fail(409, "This script has no live revision yet.")
	return databaseFailure(error, "Failed to start the session.", {
		"42501": [
			403,
			"You don't have access to this script, it's unavailable, or your account is banned."
		],
		"23514": [NOT_ENOUGH_CREDIT.code, NOT_ENOUGH_CREDIT.error],
		"55000": [
			409,
			"This script's live revision runs on an injector that is no longer supported. Its author needs to publish it again."
		]
	})
}

async function withRequired(
	caller: Caller,
	scriptId: string,
	refused: Outcome<never>
): Promise<Outcome<never>> {
	const code = refused.failure?.code
	if (code !== 402 && code !== 403) return refused
	const [{ data: quote }, microcredits] = await Promise.all([
		sessionQuote(caller.id, scriptId),
		getMicrocredits(caller.id)
	])
	if (!quote || (code === 403 && microcredits >= quote.required)) return refused
	return { data: null, failure: { ...NOT_ENOUGH_CREDIT, required: quote.required } }
}

export async function startSession(caller: Caller, scriptId: string) {
	const { data, error } = await payments
		.rpc("start_session", { p_user: caller.id, p_script: scriptId })
		.single()
	if (error) return withRequired(caller, scriptId, startFailure(error))

	const { files: names, ...session } = data
	try {
		const [files, key] = await Promise.all([
			signedFiles(scriptId, session.revision, names),
			revisionKey(scriptId, session.revision)
		])
		reportedAt.set(session.session_id, Date.now())
		return ok({ ...session, files, key, heartbeat_seconds: HEARTBEAT_SECONDS })
	} catch (e) {
		await stopSession(session.session_id)
		return fail(502, logError("Failed to prepare the script files.", e))
	}
}

export async function heartbeat(
	caller: Caller,
	sessionId: string,
	report: StatsPayload | undefined
) {
	const { data, error } = await payments
		.rpc("heartbeat_user_session", { p_user: caller.id, p_session: sessionId })
		.maybeSingle()
	if (error) return serverError("Failed to send the heartbeat.", error)
	if (!data) return fail(404, "Session not found.")

	const { end_reason: reason, ...beat } = data
	if (!beat.alive) {
		reportedAt.delete(sessionId)
		const { microcredits, charged_until } = beat
		return ok({ alive: false, reason, microcredits, charged_until })
	}
	return ok({ ...beat, stats: report && (await reportStats(sessionId, report)) })
}

async function reportStats(sessionId: string, report: StatsPayload) {
	const now = Date.now()
	const since = reportedAt.get(sessionId) ?? now - HEARTBEAT_SECONDS * 1000
	reportedAt.set(sessionId, now)

	const { error } = await stats.rpc("report_session", {
		p_session: sessionId,
		p_experience: Math.round(report.experience),
		p_gold: Math.round(report.gold),
		p_minutes: reportedMinutes(report.minutes, now - since),
		p_custom: report.custom?.map(Math.round)
	})
	if (!error) return { accepted: true }
	const refused = error.code === "23514" || error.code === "22023"
	return {
		accepted: false,
		reason: refused ? error.message : logError("Failed to update the stats.", error)
	}
}

export async function endSession(caller: Caller, sessionId: string) {
	const owned = await payments
		.from("sessions")
		.select("id")
		.eq("id", sessionId)
		.eq("user_id", caller.id)
		.maybeSingle()
	if (owned.error) return serverError("Failed to load the session.", owned.error)
	if (!owned.data) return fail(404, "Session not found.")

	const { data, error } = await stopSession(sessionId)
	if (error) return serverError("Failed to end the session.", error)

	reportedAt.delete(sessionId)
	return ok({ charged: data })
}
