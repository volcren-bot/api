import { beforeAll, describe, expect, test } from "bun:test"

let lib: typeof import("./auth")

beforeAll(async () => {
	process.env.SUPABASE_URL = "http://localhost:54321"
	process.env.SUPABASE_ANON_KEY = "anon"
	process.env.SUPABASE_SERVICE_KEY = "service"
	lib = await import("./auth")
})

describe("bearerToken", () => {
	test("reads a bearer header and nothing else", () => {
		expect(lib.bearerToken("Bearer abc.def")).toBe("abc.def")
		expect(lib.bearerToken("bearer abc")).toBe("abc")
		expect(lib.bearerToken("Basic abc")).toBeNull()
		expect(lib.bearerToken(undefined)).toBeNull()
	})
})

describe("claimedId", () => {
	const token = (payload: unknown) =>
		`h.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.s`
	const id = "7d081fdd-59de-4a4e-9c29-b2f92d9bc697"

	test("reads the subject a token claims", () => {
		expect(lib.claimedId(token({ sub: id }))).toBe(id)
	})

	test("anything but a uuid subject is no claim", () => {
		expect(lib.claimedId(token({ sub: "1 or 1=1" }))).toBeNull()
		expect(lib.claimedId(token({}))).toBeNull()
		expect(lib.claimedId("not-a-jwt")).toBeNull()
		expect(lib.claimedId("a.%%%.b")).toBeNull()
	})
})

describe("authenticate", () => {
	test("answers 401 without a token or with one that names nobody", async () => {
		expect((await lib.authenticate(undefined)).failure?.code).toBe(401)
		expect((await lib.authenticate("Bearer a.b.c")).failure?.code).toBe(401)
	})
})
