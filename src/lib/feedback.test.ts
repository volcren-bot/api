import { beforeAll, expect, test } from "bun:test"

let lib: typeof import("./feedback")

beforeAll(async () => {
	process.env.SUPABASE_URL = "http://localhost:54321"
	process.env.SUPABASE_ANON_KEY = "anon"
	process.env.SUPABASE_SERVICE_KEY = "service"
	lib = await import("./feedback")
})

test("feedbackFailure maps database errors to the statuses the launcher expects", () => {
	expect(lib.feedbackFailure({ code: "P0002" }).failure?.code).toBe(404)
	expect(lib.feedbackFailure({ code: "22023" }).failure?.code).toBe(410)
	expect(lib.feedbackFailure({ code: "54000" }).failure?.code).toBe(429)
	expect(lib.feedbackFailure({ code: "55000" }).failure?.code).toBe(409)
	expect(lib.feedbackFailure({ code: "42501" }).failure?.code).toBe(403)
	expect(lib.feedbackFailure({ code: "23514", message: "too big" }).failure).toEqual({
		code: 422,
		error: "too big"
	})
	expect(lib.feedbackFailure({ code: "XX000", message: "boom" }).failure?.code).toBe(500)
})

test("jsonBytes measures an attachment as the text it was sent as", () => {
	expect(lib.jsonBytes(undefined)).toBe(0)
	expect(lib.jsonBytes({ a: 1 })).toBe(7)
	expect(lib.jsonBytes({ a: "é" })).toBe(10)
})
