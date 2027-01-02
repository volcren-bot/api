import { Elysia, status, type Context } from "elysia"

interface IPServer {
	requestIP(request: Request): { address: string } | null
}

export function getClientIP(request: Request, server: IPServer | null | undefined) {
	return request.headers.get("x-real-ip") ?? server?.requestIP(request)?.address ?? "unknown"
}

const WINDOW_MS = 60 * 1000

export function createLimiter(max: number, error: string) {
	const hits = new Map<string, { count: number; reset: number }>()

	setInterval(() => {
		const now = Date.now()
		for (const [key, entry] of hits) if (entry.reset <= now) hits.delete(key)
	}, WINDOW_MS).unref()

	return (key: string, set: Context["set"]) => {
		const now = Date.now()
		const entry = hits.get(key)
		if (!entry || entry.reset <= now) {
			hits.set(key, { count: 1, reset: now + WINDOW_MS })
			return
		}
		if (++entry.count <= max) return
		set.headers["retry-after"] = String(Math.ceil((entry.reset - now) / 1000))
		return status(429, { error })
	}
}

export function ipRateLimit(max: number) {
	const limit = createLimiter(max, `You've reached the ${max} requests/min limit.`)
	return new Elysia().onTransform({ as: "scoped" }, ({ request, server, set }) => {
		const limited = limit(getClientIP(request, server), set)
		if (limited) throw limited
	})
}

const MAX_BODY_BYTES = 64 * 1024
export const REPORT_BODY_BYTES = 768 * 1024

export function bodyTooLarge(request: Request) {
	const length = Number(request.headers.get("content-length"))
	if (!(length > MAX_BODY_BYTES)) return false
	const { pathname } = new URL(request.url)
	const report = pathname.endsWith("/report") || pathname === "/launcher/reports"
	return !report || length > REPORT_BODY_BYTES
}

export function logError(message: string, detail?: unknown) {
	const id = crypto.randomUUID().slice(0, 8)
	console.error(`[${id}] ${message}`, detail ?? "")
	return `${message} (ref: ${id})`
}

export interface Failure {
	code: 401 | 402 | 403 | 404 | 409 | 410 | 413 | 422 | 429 | 500 | 502 | 503
	reason?: string
	error: string
	required?: number
}

export type Outcome<T> = { data: T; failure: null } | { data: null; failure: Failure }

export const ok = <T>(data: T): Outcome<T> => ({ data, failure: null })
export const fail = (code: Failure["code"], error: string): Outcome<never> => ({
	data: null,
	failure: { code, error }
})
export const serverError = (message: string, detail?: unknown) =>
	fail(500, logError(message, detail))

export interface DatabaseError {
	code?: string
	message?: string
}

export function databaseFailure(
	error: DatabaseError,
	message: string,
	known: Record<string, [code: Failure["code"], error: string]>
) {
	const match = known[error.code ?? ""]
	return match ? fail(...match) : serverError(message, error)
}

export function reply<R extends Outcome<unknown>>(outcome: R) {
	if (!outcome.failure) return outcome.data as Extract<R, { failure: null }>["data"]
	const { code, ...body } = outcome.failure
	return status(code, body)
}
