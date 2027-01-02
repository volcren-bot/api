import { beforeAll, expect, test } from "bun:test"

let lib: typeof import("./agent-sessions")

beforeAll(async () => {
	process.env.SUPABASE_URL = "http://localhost:54321"
	process.env.SUPABASE_ANON_KEY = "anon"
	process.env.SUPABASE_SERVICE_KEY = "service"
	lib = await import("./agent-sessions")
})

test("agentFailure maps database errors to the statuses the launcher expects", () => {
	expect(lib.agentFailure({ code: "P0002" }, "x").failure?.code).toBe(404)
	expect(lib.agentFailure({ code: "42501" }, "x").failure?.code).toBe(403)
	expect(lib.agentFailure({ code: "54000" }, "x").failure?.code).toBe(429)
	expect(lib.agentFailure({ code: "XX000", message: "boom" }, "x").failure?.code).toBe(500)
})
