import { createHash } from "node:crypto"
import { authenticate, bearerToken } from "./auth"
import { checkRevision } from "./checker"
import { fail, logError, ok, serverError, type Outcome } from "./request"
import { scripts } from "./supabase"
import { roleAtLeast } from "./validation"

const DEPLOY_TOKEN_PREFIX = "vdt_"

async function mayCheck(header: string | undefined, scriptId: string): Promise<Outcome<true>> {
	const token = bearerToken(header)
	if (token?.startsWith(DEPLOY_TOKEN_PREFIX)) {
		const { error } = await scripts.rpc("use_deploy_token", {
			p_script: scriptId,
			p_token_hash: createHash("sha256").update(token).digest("hex")
		})
		if (error?.code === "42501") return fail(401, "Invalid deploy token for this script.")
		if (error) return serverError("Failed to check the deploy token.", error)
		return ok(true)
	}

	const caller = await authenticate(header)
	if (caller.failure) return caller
	if (roleAtLeast(caller.data.role, "moderator")) return ok(true)
	const author = await scripts.rpc("is_author", { user_id: caller.data.id, script_id: scriptId })
	if (author.error) return serverError("Failed to check the script's author.", author.error)
	if (!author.data)
		return fail(403, "Only the script's author or a moderator can check its revisions.")
	return ok(true)
}

export async function checkRequested(
	header: string | undefined,
	scriptId: string,
	revision: number
) {
	const allowed = await mayCheck(header, scriptId)
	if (allowed.failure) return allowed

	const [{ data: version, error }, { data: live, error: liveError }] = await Promise.all([
		scripts
			.from("versions")
			.select("status")
			.eq("id", scriptId)
			.eq("revision", revision)
			.maybeSingle(),
		scripts.from("protected").select("revision").eq("id", scriptId).maybeSingle()
	])
	if (error || liveError) return serverError("Failed to read the revision.", error ?? liveError)
	if (!version) return fail(404, "Revision not found.")
	const running = version.status === "live" && live?.revision === revision
	if (version.status !== "pending" && !running)
		return fail(
			409,
			`Revision ${revision} is ${version.status}, only a pending revision or the one sessions run is checked.`
		)

	try {
		const result = await checkRevision(scriptId, revision, { requested: running })
		return ok({
			passed: result.problems.length === 0,
			injector: result.injector,
			problems: result.problems
		})
	} catch (e) {
		return fail(502, logError("The script check couldn't run.", e))
	}
}
