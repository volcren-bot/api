import { describe, expect, test } from "bun:test"
import { Elysia } from "elysia"
import { ClientReportBody, ReportBody, ScriptsQuery } from "./collection"

describe("ScriptsQuery", () => {
	const app = new Elysia()
		.onError(({ code, set }) => {
			if (code === "VALIDATION") set.status = 422
		})
		.get("/", ({ query }) => query, { query: ScriptsQuery })
	const parse = (search: string) => app.handle(new Request(`http://localhost/${search}`))

	test("leaves a missing category unset", async () => {
		expect(await (await parse("")).json()).toEqual({})
	})

	test("keeps a known category", async () => {
		expect(await (await parse("?category=boss")).json()).toEqual({ category: "boss" })
	})

	test("rejects an unknown category", async () => {
		expect((await parse("?category=nope")).status).toBe(422)
	})

	test("reads a page as numbers", async () => {
		expect(await (await parse("?offset=20&limit=20")).json()).toEqual({ offset: 20, limit: 20 })
	})

	test("rejects a page that isn't whole numbers in range", async () => {
		for (const search of ["?offset=-1", "?offset=1.5", "?limit=0", "?limit=201", "?offset=x"])
			expect((await parse(search)).status).toBe(422)
	})
})

describe("report bodies", () => {
	const app = new Elysia()
		.onError(({ code, set }) => {
			if (code === "VALIDATION") set.status = 422
		})
		.post("/session", ({ body }) => body, { body: ReportBody })
		.post("/client", ({ body }) => body, { body: ClientReportBody })
	const send = (path: string, body: object) =>
		app.handle(
			new Request(`http://localhost${path}`, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(body)
			})
		)
	const run = { kind: "bug", target: "script" }
	const client = { kind: "bug", description: "injection fails" }
	const agentLog = "[00:00:01:000][Agent]: loaded\n[00:00:02:000][Input]: click"

	test("both take an agent log next to the log", async () => {
		for (const [path, body] of [
			["/session", run],
			["/client", client]
		] as const) {
			const sent = { ...body, log: "line", agent_log: agentLog }
			expect(await (await send(path, sent)).json()).toMatchObject(sent)
		}
	})

	test("both leave a missing agent log out", async () => {
		expect(await (await send("/session", run)).json()).not.toHaveProperty("agent_log")
		expect(await (await send("/client", client)).json()).not.toHaveProperty("agent_log")
	})

	test("both refuse an agent log over 256 KiB", async () => {
		const agent_log = "x".repeat(262145)
		expect((await send("/session", { ...run, agent_log })).status).toBe(422)
		expect((await send("/client", { ...client, agent_log })).status).toBe(422)
	})
})
