import { beforeAll, describe, expect, test } from "bun:test"

let lib: typeof import("./store")

beforeAll(async () => {
	process.env.SUPABASE_URL = "http://localhost:54321"
	process.env.SUPABASE_ANON_KEY = "anon"
	process.env.SUPABASE_SERVICE_KEY = "service"
	lib = await import("./store")
})

describe("foundScript", () => {
	test("returns the row", () => {
		expect(lib.foundScript({ revision: 2, manifest: null }).data).toEqual({
			revision: 2,
			manifest: null
		})
	})

	test("no row means the script is hidden or doesn't exist", () => {
		expect(lib.foundScript(null).failure?.code).toBe(404)
	})
})

describe("redeemFailure", () => {
	test("each refusal has its own status and reason", () => {
		const cases = {
			invalid: 404,
			expired: 410,
			used: 409,
			own: 409,
			already_access: 409,
			rate_limited: 429
		}
		for (const [reason, code] of Object.entries(cases))
			expect(lib.redeemFailure(reason)).toMatchObject({ code, reason })
	})

	test("a status from a newer database is treated as invalid", () => {
		expect(lib.redeemFailure("something_new")).toMatchObject({ code: 404, reason: "invalid" })
	})
})
