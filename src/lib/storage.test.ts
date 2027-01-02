import { beforeAll, expect, test } from "bun:test"

let lib: typeof import("./storage")

beforeAll(async () => {
	process.env.SUPABASE_URL = "http://localhost:54321"
	process.env.SUPABASE_ANON_KEY = "anon"
	process.env.SUPABASE_SERVICE_KEY = "service"
	lib = await import("./storage")
})

test("revisions live in a nine digit folder", () => {
	expect(lib.revisionFolder("abc", 7)).toBe("abc/000000007")
})

test("hexKey strips the bytea prefix PostgREST adds", () => {
	expect(lib.hexKey("\\x" + "ab".repeat(32))).toBe("ab".repeat(32))
	expect(lib.hexKey("ab".repeat(32))).toBe("ab".repeat(32))
})
