import { describe, expect, test } from "bun:test"
import { Elysia } from "elysia"
import {
	bodyTooLarge,
	createLimiter,
	databaseFailure,
	getClientIP,
	ipRateLimit,
	logError
} from "./request"

describe("createLimiter", () => {
	test("allows up to max hits per key, then answers 429 with Retry-After", () => {
		const limit = createLimiter(2, "Slow down.")
		const set = { headers: {} as Record<string, string> } as Parameters<typeof limit>[1]
		expect([limit("a", set), limit("a", set)]).toEqual([undefined, undefined])
		expect(limit("a", set)).toMatchObject({ code: 429, response: { error: "Slow down." } })
		expect(set.headers["retry-after"]).toBe("60")
		expect(limit("b", set)).toBeUndefined()
	})
})

describe("getClientIP", () => {
	test("prefers X-Real-IP, then the socket", () => {
		const server = { requestIP: () => ({ address: "10.0.0.1" }) }
		expect(
			getClientIP(new Request("http://x", { headers: { "x-real-ip": "1.2.3.4" } }), server)
		).toBe("1.2.3.4")
		expect(getClientIP(new Request("http://x"), server)).toBe("10.0.0.1")
		expect(getClientIP(new Request("http://x"), null)).toBe("unknown")
	})
})

test("logError returns the message with a ref id", () => {
	expect(logError("Nope")).toMatch(/^Nope \(ref: [0-9a-f]{8}\)$/)
})

describe("ipRateLimit", () => {
	const app = new Elysia()
		.use(new Elysia({ prefix: "/a" }).use(ipRateLimit(2)).get("", () => "a"))
		.use(new Elysia({ prefix: "/b" }).use(ipRateLimit(2)).get("", () => "b"))
	const get = (path: string, ip: string) =>
		app.handle(new Request(`http://localhost${path}`, { headers: { "x-real-ip": ip } }))

	test("limits each IP on each route group on its own, and answers in JSON", async () => {
		expect((await get("/a", "1.1.1.1")).status).toBe(200)
		expect((await get("/a", "1.1.1.1")).status).toBe(200)
		const limited = await get("/a", "1.1.1.1")
		expect(limited.status).toBe(429)
		expect(limited.headers.get("retry-after")).toBe("60")
		expect(await limited.json()).toEqual({ error: "You've reached the 2 requests/min limit." })
		expect((await get("/a", "2.2.2.2")).status).toBe(200)
		expect((await get("/b", "1.1.1.1")).status).toBe(200)
	})
})

describe("databaseFailure", () => {
	test("answers a known code and hides an unknown one behind a ref", () => {
		const known = { P0002: [404, "Gone."] } as Record<string, [404, string]>
		expect(databaseFailure({ code: "P0002" }, "Nope.", known).failure).toEqual({
			code: 404,
			error: "Gone."
		})
		const unknown = databaseFailure({ code: "XX000", message: "secret" }, "Nope.", known).failure
		expect(unknown?.code).toBe(500)
		expect(unknown?.error).toMatch(/^Nope\. \(ref: [0-9a-f]{8}\)$/)
	})
})

describe("bodyTooLarge", () => {
	const sized = (path: string, length?: string) =>
		bodyTooLarge(
			new Request(`http://x${path}`, { headers: length ? { "content-length": length } : {} })
		)

	test("only a report may carry a big body", () => {
		expect(sized("/launcher/sessions/x/heartbeat", String(64 * 1024))).toBe(false)
		expect(sized("/launcher/sessions/x/heartbeat", String(64 * 1024 + 1))).toBe(true)
		expect(sized("/launcher/sessions/x/report", String(768 * 1024))).toBe(false)
		expect(sized("/launcher/sessions/x/report", String(768 * 1024 + 1))).toBe(true)
		expect(sized("/launcher/reports", String(768 * 1024))).toBe(false)
		expect(sized("/launcher/reports", String(768 * 1024 + 1))).toBe(true)
	})

	test("a missing or unreadable length is left to the server", () => {
		expect(sized("/launcher/me")).toBe(false)
		expect(sized("/launcher/me", "lots")).toBe(false)
	})
})
