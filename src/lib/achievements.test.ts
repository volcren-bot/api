import { beforeAll, describe, expect, test } from "bun:test"
import { Elysia } from "elysia"
import { AchievementBody } from "./types/collection"
import type { Credits } from "./achievements"

let lib: typeof import("./achievements")

beforeAll(async () => {
	process.env.SUPABASE_URL = "http://localhost:54321"
	process.env.SUPABASE_ANON_KEY = "anon"
	process.env.SUPABASE_SERVICE_KEY = "service"
	lib = await import("./achievements")
})

const credits = (overrides: Partial<Credits> = {}): Credits => ({
	userDiscord: "222",
	authorDiscord: "111",
	authorName: "author",
	title: "Miner",
	url: "miner",
	...overrides
})

describe("trimValue", () => {
	test("keeps at most three significant digits with K, M and B", () => {
		const cases: [number, string][] = [
			[0, "0"],
			[950, "950"],
			[999, "999"],
			[1000, "1K"],
			[1500, "1.5K"],
			[12_345, "12.3K"],
			[123_456, "123K"],
			[999_999, "999K"],
			[1_000_000, "1M"],
			[1_250_000, "1.25M"],
			[1_150_000, "1.15M"],
			[45_600_000, "45.6M"],
			[2_000_000_000, "2B"],
			[2_147_483_647, "2.14B"],
			[1_234_000_000_000, "1234B"]
		]
		for (const [value, text] of cases) expect(lib.trimValue(value)).toBe(text)
	})
})

describe("messages", () => {
	test("a named level hides the level below 99", () => {
		expect(lib.levelMessage(credits(), "Mining", 85)).toBe(
			"**<@222>** got a level in **Mining** using VOLCREN's [Miner](https://volcren.com/scripts/miner) by **<@111>**."
		)
		expect(lib.levelMessage(credits(), "Mining", 99)).toContain("**<@222>** got **99 Mining**")
	})

	test("an anonymous level gives the exact level and no user", () => {
		expect(lib.levelMessage(credits({ userDiscord: null }), "Mining", 85)).toBe(
			"A VOLCREN user got **85 Mining** using VOLCREN's [Miner](https://volcren.com/scripts/miner) by **<@111>**."
		)
	})

	test("an anonymous drop names no user", () => {
		expect(
			lib.dropMessage(credits({ userDiscord: null }), "Abyssal whip", 1, 1_500_000)
		).toStartWith("A VOLCREN user got an **Abyssal whip** worth **1.5M GP**")
	})

	test("a single drop takes a or an", () => {
		expect(lib.dropMessage(credits(), "Dragon pickaxe", 1, 2_500_000)).toBe(
			"**<@222>** got a **Dragon pickaxe** worth **2.5M GP** using VOLCREN's [Miner](https://volcren.com/scripts/miner) by **<@111>**."
		)
		expect(lib.dropMessage(credits(), "Abyssal whip", 1, 1_500_000)).toContain(
			"got an **Abyssal whip** worth **1.5M GP**"
		)
	})

	test("a stack shows its count and the whole stack's value", () => {
		expect(lib.dropMessage(credits(), "Dragon bones", 1234, 3_085_000)).toContain(
			"got **1,234 × Dragon bones** worth **3.08M GP**"
		)
	})

	test("an untradeable drop has no value", () => {
		expect(lib.dropMessage(credits(), "Huntsman's kit", 1, null)).toBe(
			"**<@222>** got a **Huntsman's kit** using VOLCREN's [Miner](https://volcren.com/scripts/miner) by **<@111>**."
		)
	})

	test("an author without a Discord id is named instead", () => {
		expect(
			lib.levelMessage(credits({ authorDiscord: null, authorName: "some_one" }), "Mining", 99)
		).toContain("by **some\\_one**.")
	})

	test("titles can't break the markdown or mention anyone", () => {
		const text = lib.levelMessage(
			credits({ title: "[x](https://evil) @everyone **bold**" }),
			"Mining",
			90
		)
		expect(text).toContain("[\\[x\\]\\(https\\://evil\\) \\@everyone \\*\\*bold\\*\\*](")
	})

	test("links get no embeds", () => {
		expect(lib.discordBody("x", credits()).flags).toBe(4)
	})

	test("only the user and the author are pinged, once each", () => {
		expect(lib.discordBody("x", credits()).allowed_mentions).toEqual({
			parse: [],
			users: ["222", "111"]
		})
		expect(lib.discordBody("x", credits({ authorDiscord: "222" })).allowed_mentions.users).toEqual([
			"222"
		])
		expect(lib.discordBody("x", credits({ authorDiscord: null })).allowed_mentions.users).toEqual([
			"222"
		])
		expect(lib.discordBody("x", credits({ userDiscord: null })).allowed_mentions.users).toEqual([
			"111"
		])
	})
})

describe("achievementsWebhook", () => {
	test("takes only https Discord webhook URLs", () => {
		const ok = "https://discord.com/api/webhooks/1/abc"
		expect(lib.achievementsWebhook(ok)).toBe(ok)
		expect(lib.achievementsWebhook("https://ptb.discordapp.com/api/webhooks/1/abc")).not.toBeNull()
		for (const bad of [
			undefined,
			"",
			"http://discord.com/api/webhooks/1/abc",
			"https://discord.com.evil.org/api/webhooks/1/abc",
			"https://discord.com/channels/1",
			"https://user:pass@discord.com/api/webhooks/1/abc",
			"nope"
		])
			expect(lib.achievementsWebhook(bad)).toBeNull()
	})
})

describe("prices", () => {
	test("a unit price is the mean of high and low, or whichever there is", () => {
		expect(lib.unitPrice({ high: 101, low: 100 })).toBe(100)
		expect(lib.unitPrice({ high: 5 })).toBe(5)
		expect(lib.unitPrice({ low: 7, high: null })).toBe(7)
		expect(lib.unitPrice(undefined)).toBeNull()
	})

	test("parsePrices keys names and prices by id and keeps unpriced items", () => {
		const items = lib.parsePrices(
			[
				{ id: 4151, name: "Abyssal whip" },
				{ id: 6570, name: "Fire cape" },
				{ id: "x", name: "Bad" }
			],
			{ data: { "4151": { high: 1_600_000, low: 1_500_000 } } }
		)
		expect(items.get(4151)).toEqual({ name: "Abyssal whip", price: 1_550_000, tradeable: true })
		expect(items.get(6570)).toEqual({ name: "Fire cape", price: null, tradeable: true })
		expect(items.size).toBe(2)
	})

	test("parsePrices refuses answers that aren't the API's", () => {
		expect(() => lib.parsePrices({}, { data: {} })).toThrow()
		expect(() => lib.parsePrices([], { data: {} })).toThrow()
		expect(() => lib.parsePrices([{ id: 1, name: "a" }], {})).toThrow()
	})

	test("parseItemName reads the wiki's bucket answer", () => {
		expect(
			lib.parseItemName({ bucket: [{ item_id: ["29309"], item_name: "Huntsman's kit" }] })
		).toBe("Huntsman's kit")
		expect(lib.parseItemName({ bucket: [] })).toBeNull()
		expect(() => lib.parseItemName({ error: "bad query" })).toThrow()
	})
})

describe("mapClaimError", () => {
	test("maps database refusals to the statuses the launcher expects", () => {
		expect(lib.mapClaimError({ code: "P0002" }).code).toBe(404)
		expect(lib.mapClaimError({ code: "42501" }).code).toBe(403)
		expect(
			lib.mapClaimError({ code: "23514", message: "The script doesn't train Crafting" })
		).toEqual({
			code: 422,
			error: "The script doesn't train Crafting"
		})
		expect(lib.mapClaimError({ code: "54000" }).code).toBe(429)
		expect(lib.mapClaimError({ code: "XX000" }).code).toBe(500)
	})
})

describe("AchievementBody", () => {
	const app = new Elysia()
		.onError(({ code, set }) => {
			if (code === "VALIDATION") set.status = 422
		})
		.post("/", ({ body }) => body, { body: AchievementBody })
	const send = (body: unknown) =>
		app.handle(
			new Request("http://localhost/", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(body)
			})
		)

	test("takes a level and a drop", async () => {
		expect((await send({ kind: "level", skill: "Mining", level: 85, named: false })).status).toBe(
			200
		)
		expect((await send({ kind: "drop", item_id: 4151, quantity: 2, named: true })).status).toBe(200)
	})

	test("drops fields it doesn't know, so a loader can't price its own drop", async () => {
		const answer = await send({ kind: "drop", item_id: 4151, quantity: 1, named: true, value: 999 })
		expect(await answer.json()).toEqual({ kind: "drop", item_id: 4151, quantity: 1, named: true })
	})

	test("refuses anything else", async () => {
		for (const body of [
			{ kind: "level", skill: "Mining", level: 85 },
			{ kind: "level", skill: "Mining", level: 85, named: "yes" },
			{ kind: "level", skill: "mining", level: 85, named: true },
			{ kind: "level", skill: "Mining", level: 100 },
			{ kind: "level", skill: "Mining", level: 85.5 },
			{ kind: "level", skill: "Mining" },
			{ kind: "drop", item_id: 0, quantity: 1 },
			{ kind: "drop", item_id: 4151, quantity: 0 },
			{ kind: "drop", item_id: 2147483648, quantity: 1 },
			{ kind: "drop", item: "Abyssal whip", quantity: 1 },
			{ kind: "message", text: "hi" },
			{}
		])
			expect((await send(body)).status).toBe(422)
	})
})
