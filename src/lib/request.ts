import { status, type Context } from "elysia"
import { rateLimit } from "elysia-rate-limit"
import type { ElysiaApp } from "$src/index"

interface IPServer {
	requestIP(request: Request): { address: string } | null
}

export function getClientIP(request: Request, server: IPServer | null | undefined) {
	return request.headers.get("x-real-ip") ?? server?.requestIP(request)?.address ?? "unknown"
}

const WINDOW_MS = 60 * 1000

export const ipRateLimit = (app: ElysiaApp, max: number) =>
	rateLimit({
		scoping: "scoped",
		duration: WINDOW_MS,
		max,
		errorResponse: `You've reached the ${max} requests/min limit.`,
		generator: getClientIP,
		injectServer: () => app.server
	})

const MAX_BODY_BYTES = 64 * 1024
export const REPORT_BODY_BYTES = 768 * 1024

export function bodyTooLarge(path: string, contentLength: string | null) {
	const length = Number(contentLength)
	if (!contentLength || !Number.isFinite(length)) return false
	const report = path.endsWith("/report") || path === "/launcher/reports"
	return length > (report ? REPORT_BODY_BYTES : MAX_BODY_BYTES)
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
export const fail = (failure: Failure): Outcome<never> => ({ data: null, failure })
export const internalError = (message: string, detail?: unknown): Failure => ({
	code: 500,
	error: logError(message, detail)
})
export const serverError = (message: string, detail?: unknown) =>
	fail(internalError(message, detail))

export function reply<R extends Outcome<unknown>>(outcome: R) {
	if (!outcome.failure) return outcome.data as Extract<R, { failure: null }>["data"]
	const { code, ...body } = outcome.failure
	return status(code, body)
}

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
			return null
		}
		if (++entry.count <= max) return null
		set.headers["retry-after"] = String(Math.ceil((entry.reset - now) / 1000))
		return status(429, { error })
	}
}
