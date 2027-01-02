import type { Caller } from "./auth"
import { fail, ok, serverError, type Failure, type Outcome } from "./request"
import { asUser, payments, scripts } from "./supabase"
import { MAX_LISTED, type ScriptsFilter } from "./types/collection"
import { roleAtLeast } from "./validation"

const COVERS_URL = `${process.env.SUPABASE_URL}/storage/v1/object/public/imgs/scripts`

export const foundScript = <T>(row: T | null | undefined): Outcome<T> =>
	row ? ok(row) : fail(404, "Script not found.")

export async function listScripts(
	caller: Caller,
	{ community = false, offset = 0, limit = MAX_LISTED }: ScriptsFilter
) {
	if (community && !roleAtLeast(caller.role, "tester"))
		return fail(403, "Only testers can browse community scripts.")

	const { data, error } = await scripts.rpc("store_page", {
		p_user: caller.id,
		p_community: community,
		p_offset: offset,
		p_limit: limit + 1
	})
	if (error) return serverError("Failed to load the scripts.", error)
	return ok({
		scripts: data
			.slice(0, limit)
			.map((script) => ({ ...script, cover_url: `${COVERS_URL}/${script.id}/cover.webp` })),
		more: data.length > limit
	})
}

export const sessionQuote = (userId: string, scriptId: string) =>
	payments.rpc("session_quote", { p_user: userId, p_script: scriptId }).maybeSingle()

export async function quoteScript(caller: Caller, scriptId: string) {
	const { data, error } = await sessionQuote(caller.id, scriptId)
	if (error) return serverError("Failed to quote the script.", error)
	return foundScript(data)
}

export async function getManifest(caller: Caller, scriptId: string) {
	const { data, error } = await asUser(caller.token)
		.schema("scripts")
		.rpc("live_manifest", { script_id: scriptId })
		.maybeSingle()
	if (error) return serverError("Failed to load the script's manifest.", error)
	return foundScript(data)
}

export async function getContent(caller: Caller, scriptId: string) {
	const { data, error } = await asUser(caller.token)
		.schema("scripts")
		.from("scripts")
		.select("content")
		.eq("id", scriptId)
		.maybeSingle()
	if (error) return serverError("Failed to load the script's content.", error)
	return foundScript(data)
}

const REDEEM_FAILURES: Record<string, [code: Failure["code"], error: string]> = {
	invalid: [404, "This share code is not valid."],
	expired: [410, "This share code has expired."],
	used: [409, "This share code has already been used."],
	own: [409, "You can't redeem your own share code."],
	already_access: [409, "You already have access to this script."],
	rate_limited: [429, "Too many failed attempts. Try again later."]
}

export function redeemFailure(status: string): Failure {
	const reason = status in REDEEM_FAILURES ? status : "invalid"
	const [code, error] = REDEEM_FAILURES[reason]
	return { code, error, reason }
}

export async function redeemCode(caller: Caller, code: string) {
	const { data, error } = await asUser(caller.token)
		.schema("scripts")
		.rpc("redeem_share_code", { p_code: code })
		.single()
	if (error?.code === "42501") return fail(403, "This account can't redeem codes.")
	if (error) return serverError("Failed to redeem the code.", error)
	if (data.status !== "ok") return { data: null, failure: redeemFailure(data.status) }
	return ok({ script_id: data.script_id, url: data.url })
}

export async function removeGrant(caller: Caller, scriptId: string) {
	const { data, error } = await asUser(caller.token)
		.schema("scripts")
		.from("grants")
		.delete()
		.eq("script_id", scriptId)
		.eq("user_id", caller.id)
		.select("script_id")
	if (error) return serverError("Failed to remove the script.", error)
	if (!data.length) return fail(404, "This script isn't granted to your account.")
	return ok({ removed: true })
}
