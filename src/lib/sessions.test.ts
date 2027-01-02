import { beforeAll, expect, test } from "bun:test"

let lib: typeof import("./sessions")

beforeAll(async () => {
	process.env.SUPABASE_URL = "http://localhost:54321"
	process.env.SUPABASE_ANON_KEY = "anon"
	process.env.SUPABASE_SERVICE_KEY = "service"
	lib = await import("./sessions")
})

test("startFailure maps database errors to the statuses the launcher expects", () => {
	expect(lib.startFailure({ code: "42501" }).failure?.code).toBe(403)
	expect(lib.startFailure({ code: "23514" }).failure?.code).toBe(402)
	expect(lib.startFailure({ code: "55000" }).failure?.code).toBe(409)
	expect(
		lib.startFailure({ code: "P0001", message: "script x has no live revision" }).failure?.code
	).toBe(409)
	expect(lib.startFailure({ code: "XX000", message: "boom" }).failure?.code).toBe(500)
})
