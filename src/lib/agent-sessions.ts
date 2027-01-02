import type { Caller } from "./auth"
import { databaseFailure, ok, type DatabaseError } from "./request"
import { HEARTBEAT_SECONDS } from "./sessions"
import { payments } from "./supabase"

const MAX_GAP_SECONDS = 2 * HEARTBEAT_SECONDS

export const agentFailure = (error: DatabaseError, message: string) =>
	databaseFailure(error, message, {
		P0002: [404, "Agent session not found."],
		"42501": [403, "This account is banned."],
		"54000": [429, "Too many agent sessions are open. End one first."]
	})

export async function startAgentSession(caller: Caller) {
	const { data, error } = await payments.rpc("start_agent_session", { p_user: caller.id })
	if (error) return agentFailure(error, "Failed to start the agent session.")
	return ok({ id: data, heartbeat_seconds: HEARTBEAT_SECONDS })
}

export async function agentHeartbeat(caller: Caller, sessionId: string) {
	const { data, error } = await payments.rpc("heartbeat_agent_session", {
		p_user: caller.id,
		p_session: sessionId,
		p_max_gap: MAX_GAP_SECONDS
	})
	if (error) return agentFailure(error, "Failed to send the agent heartbeat.")
	return ok({ ended: !data })
}

export async function endAgentSession(caller: Caller, sessionId: string) {
	const { error } = await payments.rpc("end_agent_session", {
		p_user: caller.id,
		p_session: sessionId,
		p_max_gap: MAX_GAP_SECONDS
	})
	if (error) return agentFailure(error, "Failed to end the agent session.")
	return ok({ ended: true })
}
