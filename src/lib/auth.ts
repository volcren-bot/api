import { Elysia } from "elysia"
import { fail, ok, reply, serverError, type Outcome } from "./request"
import { profiles, verifyToken } from "./supabase"
import { AuthHeaders } from "./types/collection"
import type { Role } from "./validation"

export interface Caller {
	id: string
	token: string
	username: string
	role: Role
}

export function bearerToken(header: string | undefined) {
	return header?.match(/^Bearer (\S+)$/i)?.[1] ?? null
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function claimedId(token: string) {
	try {
		const payload = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString())
		const sub: unknown = payload?.sub
		return typeof sub === "string" && UUID.test(sub) ? sub : null
	} catch {
		return null
	}
}

const invalidSession = () => fail(401, "Your session is invalid or has expired.")

export async function authenticate(header: string | undefined): Promise<Outcome<Caller>> {
	const token = bearerToken(header)
	if (!token) return fail(401, "Missing access token.")

	const claimed = claimedId(token)
	if (!claimed) return invalidSession()

	const [id, { data, error }] = await Promise.all([
		verifyToken(token),
		profiles.from("profiles").select("username, role, banned_at").eq("id", claimed).maybeSingle()
	])
	if (id !== claimed) return invalidSession()
	if (error) return serverError("Failed to load your account.", error)
	if (!data) return fail(403, "This account no longer exists.")
	if (data.banned_at) return fail(403, "This account is banned.")

	return ok({ id, token, username: data.username, role: data.role })
}

export const auth = new Elysia({ name: "auth" }).macro({
	auth: {
		headers: AuthHeaders,
		detail: { security: [{ bearerAuth: [] }] },
		async resolve({ headers }) {
			const result = await authenticate(headers.authorization)
			return result.failure ? reply(result) : { caller: result.data }
		}
	}
})
