import type { Caller } from "./auth"
import { databaseFailure, fail, ok, serverError, type DatabaseError } from "./request"
import { feedback } from "./supabase"
import type { ClientReportPayload, ReportPayload } from "./types/collection"
import type { Json } from "./types/supabase"

const MAX_SNAPSHOT_BYTES = 48 * 1024
const MAX_DIAGNOSTICS_BYTES = 12 * 1024
const MAX_SETTINGS_BYTES = 12 * 1024

export const feedbackFailure = (error: DatabaseError) =>
	databaseFailure(error, "The feedback couldn't be saved.", {
		P0002: [404, "Session not found."],
		"22023": [410, "Only sessions of the last 24 hours can be scored or reported."],
		"54000": [429, "You've sent 5 reports in the last hour. Try again later."],
		"55000": [409, "Run the script for an hour in one session before scoring it."],
		"42501": [403, "This account is banned."],
		"23514": [422, error.message ?? "The report is too large."]
	})

export async function recentSessions(caller: Caller) {
	const { data, error } = await feedback.rpc("recent_sessions", { p_user: caller.id })
	if (error) return serverError("Failed to list your sessions.", error)
	return ok({ sessions: data })
}

export async function scoreSession(caller: Caller, sessionId: string, score: number) {
	const { error } = await feedback.rpc("score_session", {
		p_user: caller.id,
		p_session: sessionId,
		p_score: score
	})
	if (error) return feedbackFailure(error)
	return ok({ score })
}

export function jsonBytes(value: unknown) {
	return value === undefined ? 0 : Buffer.byteLength(JSON.stringify(value), "utf8")
}

function tooLarge(report: ClientReportPayload & Pick<ReportPayload, "settings">) {
	if (jsonBytes(report.snapshot) > MAX_SNAPSHOT_BYTES)
		return fail(413, "The snapshot is too large.")
	if (jsonBytes(report.diagnostics) > MAX_DIAGNOSTICS_BYTES)
		return fail(413, "The diagnostics are too large.")
	if (jsonBytes(report.settings) > MAX_SETTINGS_BYTES)
		return fail(413, "The settings are too large.")
	return null
}

const orNull = (value: Record<string, unknown> | undefined) => (value ?? null) as Json

const reportArguments = (caller: Caller, report: ClientReportPayload) => ({
	p_user: caller.id,
	p_kind: report.kind,
	p_description: report.description,
	p_log: report.log ?? "",
	p_agent_log: report.agent_log ?? "",
	p_snapshot: orNull(report.snapshot),
	p_diagnostics: orNull(report.diagnostics)
})

export async function reportSession(caller: Caller, sessionId: string, report: ReportPayload) {
	const refused = tooLarge(report)
	if (refused) return refused

	const { data, error } = await feedback.rpc("report_session", {
		...reportArguments(caller, report),
		p_session: sessionId,
		p_target: report.target,
		p_settings: orNull(report.settings)
	})
	if (error) return feedbackFailure(error)
	return ok({ report_id: data })
}

export async function reportClient(caller: Caller, report: ClientReportPayload) {
	const refused = tooLarge(report)
	if (refused) return refused

	const { data, error } = await feedback.rpc("file_report", {
		...reportArguments(caller, report),
		p_target: "client"
	})
	if (error) return feedbackFailure(error)
	return ok({ report_id: data })
}
