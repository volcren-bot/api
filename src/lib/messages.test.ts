import { beforeAll, describe, expect, test } from "bun:test"

let lib: typeof import("./messages")

beforeAll(async () => {
	process.env.SUPABASE_URL = "http://localhost:54321"
	process.env.SUPABASE_ANON_KEY = "anon"
	process.env.SUPABASE_SERVICE_KEY = "service"
	lib = await import("./messages")
})

describe("replyFailure", () => {
	test("maps database errors to the statuses the launcher expects", () => {
		expect(lib.replyFailure({ code: "P0002" }).failure?.code).toBe(404)
		expect(lib.replyFailure({ code: "55000" }).failure?.code).toBe(409)
		expect(lib.replyFailure({ code: "42501" }).failure?.code).toBe(403)
		expect(lib.replyFailure({ code: "23514" }).failure?.code).toBe(422)
		expect(lib.replyFailure({ code: "XX000", message: "boom" }).failure?.code).toBe(500)
	})

	test("tells a full conversation from too many replies", () => {
		expect(
			lib.replyFailure({ code: "54000", message: "this conversation is full" }).failure?.error
		).toBe("This conversation is full.")
		expect(
			lib.replyFailure({ code: "54000", message: "too many replies" }).failure?.error
		).toStartWith("You've sent 30 replies")
	})
})
