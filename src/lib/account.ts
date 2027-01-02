import { UUID, type Caller } from "./auth"
import { fail, logError, ok, serverError } from "./request"
import { anonClient, payments, profiles, supabaseAdmin } from "./supabase"

export const API_VERSION = 3
const MINUTES_PER_MONTH = 30 * 24 * 60

export async function getMicrocredits(userId: string) {
	const { data } = await payments
		.from("accounts")
		.select("microcredits")
		.eq("user_id", userId)
		.maybeSingle()
	return data?.microcredits ?? 0
}

export async function getMe(caller: Caller) {
	const gift = await payments.rpc("grant_referral_gift", { p_user: caller.id })
	if (gift.error) logError("Failed to grant the referral gift.", gift.error)
	const [config, microcredits] = await Promise.all([
		payments.from("config").select("min_balance_minutes").single(),
		getMicrocredits(caller.id)
	])
	if (config.error) return serverError("Failed to load the billing settings.", config.error)
	return ok({
		username: caller.username,
		role: caller.role,
		microcredits,
		min_balance_minutes: config.data.min_balance_minutes,
		minutes_per_month: MINUTES_PER_MONTH,
		api_version: API_VERSION
	})
}

export async function impersonate(caller: Caller, user: string) {
	if (caller.role !== "administrator")
		return fail(403, "Only administrators can log in as another user.")

	const { data: target, error } = await profiles
		.from("profiles")
		.select("id, username")
		.eq(UUID.test(user) ? "id" : "username", user)
		.maybeSingle()
	if (error) return serverError("Failed to look up the user.", error)
	if (!target) return fail(404, `No user with the UUID or username ${user}.`)

	const logged = await profiles.rpc("log_impersonation", { p_admin: caller.id, p_user: target.id })
	if (logged.error?.code === "42501") return fail(403, "Administrators can't be impersonated.")
	if (logged.error) return serverError("Failed to record the login.", logged.error)

	const account = await supabaseAdmin.auth.admin.getUserById(target.id)
	const email = account.data.user?.email
	if (!email) return fail(404, `${target.username} has no email to log in with.`)

	const link = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email })
	if (link.error) return serverError("Failed to create the login.", link.error)
	const verified = await anonClient().auth.verifyOtp({
		token_hash: link.data.properties.hashed_token,
		type: "magiclink"
	})
	const session = verified.data.session
	if (!session) return serverError("Failed to log in as the user.", verified.error)

	console.log(`Admin ${caller.id} logged in as ${target.id} from the loader`)
	return ok({
		username: target.username,
		access_token: session.access_token,
		refresh_token: session.refresh_token,
		expires_in: session.expires_in
	})
}
