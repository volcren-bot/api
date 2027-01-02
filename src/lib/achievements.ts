import { databaseFailure, fail, logError, ok, type DatabaseError, type Outcome } from "./request"
import { stats } from "./supabase"
import type { Caller } from "./auth"
import type { AchievementPayload } from "./types/collection"

const SITE_URL = "https://volcren.com"
const MAPPING_URL = "https://prices.runescape.wiki/api/v1/osrs/mapping"
const LATEST_URL = "https://prices.runescape.wiki/api/v1/osrs/latest"
const WIKI_API_URL = "https://oldschool.runescape.wiki/api.php"
const UNKNOWN_NAME_RETRY_MS = 60 * 60 * 1000
const MAX_CACHED_NAMES = 5000
const USER_AGENT = "VOLCREN-API achievement announcements (+https://volcren.com)"
const PRICES_EVERY_MS = 60 * 60 * 1000
const PRICES_RETRY_MS = 5 * 60 * 1000
const TIMEOUT_MS = 10_000
const DISCORD_HOST = /^(canary\.|ptb\.)?discord(app)?\.com$/
const SNOWFLAKE = /^\d{1,20}$/
const SUPPRESS_EMBEDS = 1 << 2

interface Item {
	name: string
	price: number | null
	tradeable: boolean
}

export function achievementsWebhook(value: string | undefined) {
	if (!value) return null
	try {
		const url = new URL(value)
		const discord =
			url.protocol === "https:" &&
			!url.username &&
			!url.password &&
			DISCORD_HOST.test(url.hostname) &&
			url.pathname.startsWith("/api/webhooks/")
		return discord ? url.toString() : null
	} catch {
		return null
	}
}

function escapeMarkdown(text: string) {
	return text.replace(/\s+/g, " ").replace(/[\\*_~`|>[\]()#<@:-]/g, "\\$&")
}

export function trimValue(value: number) {
	const units: [number, string][] = [
		[1e9, "B"],
		[1e6, "M"],
		[1e3, "K"]
	]
	for (const [size, suffix] of units) {
		if (value < size) continue
		const whole = Math.floor(value / size)
		const digits = whole >= 100 ? 0 : whole >= 10 ? 1 : 2
		return `${Math.floor((value * 10 ** digits) / size) / 10 ** digits}${suffix}`
	}
	return String(Math.floor(value))
}

export interface Credits {
	authorDiscord: string | null
	authorName: string
	title: string
	url: string
}

function signature(credits: Credits) {
	const author = credits.authorDiscord
		? `<@${credits.authorDiscord}>`
		: escapeMarkdown(credits.authorName)
	const link = `${SITE_URL}/scripts/${encodeURIComponent(credits.url)}`
	return `using VOLCREN's [${escapeMarkdown(credits.title)}](${link}) by **${author}**.`
}

export const levelMessage = (credits: Credits, skill: string, level: number) =>
	`A VOLCREN user got **${level} ${skill}** ${signature(credits)}`

export function dropMessage(
	credits: Credits,
	item: string,
	quantity: number,
	value: number | null
) {
	const name = escapeMarkdown(item)
	const drop =
		quantity === 1
			? `${/^[aeiou]/i.test(item) ? "an" : "a"} **${name}**`
			: `**${quantity.toLocaleString("en-US")} × ${name}**`
	const worth = value === null ? "" : ` worth **${trimValue(value)} GP**`
	return `A VOLCREN user got ${drop}${worth} ${signature(credits)}`
}

export const discordBody = (content: string, { authorDiscord }: Credits) => ({
	content,
	allowed_mentions: { parse: [], users: authorDiscord ? [authorDiscord] : [] },
	flags: SUPPRESS_EMBEDS
})

export function unitPrice(trade: { high?: unknown; low?: unknown } | undefined) {
	const price = (value: unknown) =>
		typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null
	const high = price(trade?.high)
	const low = price(trade?.low)
	if (high !== null && low !== null) return Math.floor((high + low) / 2)
	return high ?? low
}

export function parsePrices(mapping: unknown, latest: unknown) {
	if (!Array.isArray(mapping)) throw new Error("The item mapping isn't a list.")
	const data = (latest as { data?: unknown } | null)?.data
	if (!data || typeof data !== "object") throw new Error("The latest prices have no data.")
	const trades = data as Record<string, { high?: unknown; low?: unknown }>
	const items = new Map<number, Item>()
	for (const entry of mapping as { id?: unknown; name?: unknown }[]) {
		if (!Number.isSafeInteger(entry?.id) || typeof entry?.name !== "string" || !entry.name.trim())
			continue
		const id = entry.id as number
		items.set(id, {
			name: entry.name.trim(),
			price: unitPrice(trades[String(id)]),
			tradeable: true
		})
	}
	if (!items.size) throw new Error("The item mapping is empty.")
	return items
}

let prices: Map<number, Item> | null = null
let nextFetch = 0
let fetching: Promise<void> | null = null

async function getJson(url: string) {
	const response = await fetch(url, {
		headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
		redirect: "error",
		signal: AbortSignal.timeout(TIMEOUT_MS)
	})
	if (!response.ok) throw new Error(`${url} answered ${response.status}.`)
	return response.json()
}

async function refreshPrices() {
	try {
		const [mapping, latest] = await Promise.all([getJson(MAPPING_URL), getJson(LATEST_URL)])
		prices = parsePrices(mapping, latest)
		nextFetch = Date.now() + PRICES_EVERY_MS
	} catch (error) {
		nextFetch = Date.now() + PRICES_RETRY_MS
		logError("Couldn't refresh the item prices.", error)
	}
}

async function tradeableItems() {
	if (Date.now() >= nextFetch)
		await (fetching ??= refreshPrices().finally(() => {
			fetching = null
		}))
	return prices
}

export function parseItemName(answer: unknown) {
	const rows = (answer as { bucket?: unknown } | null)?.bucket
	if (!Array.isArray(rows)) throw new Error("The wiki's item lookup has no rows.")
	const name = rows
		.map((row) => (row as { item_name?: unknown } | null)?.item_name)
		.find((name): name is string => typeof name === "string" && !!name.trim())
	return name?.trim() ?? null
}

const names = new Map<number, { name: string | null; until: number }>()

async function untradeableName(id: number) {
	const cached = names.get(id)
	if (cached && Date.now() < cached.until) return cached.name
	const query = `bucket('infobox_item').select('item_name','item_id').where('item_id','${id}').run()`
	const url = `${WIKI_API_URL}?${new URLSearchParams({ action: "bucket", format: "json", query })}`
	const name = parseItemName(await getJson(url))
	if (names.size >= MAX_CACHED_NAMES) names.clear()
	names.set(id, { name, until: name ? Infinity : Date.now() + UNKNOWN_NAME_RETRY_MS })
	return name
}

async function itemById(id: number): Promise<Outcome<Item>> {
	const tradeable = await tradeableItems()
	if (!tradeable) return fail(502, "The item prices couldn't be loaded.")
	const item = tradeable.get(id)
	if (item) return ok(item)
	try {
		const name = await untradeableName(id)
		return name ? ok({ name, price: null, tradeable: false }) : fail(422, `Item ${id} isn't known.`)
	} catch (error) {
		return fail(502, logError("Couldn't look up an item on the wiki.", error))
	}
}

interface Claim {
	args:
		| { p_skill: string; p_level: number }
		| { p_item: number; p_quantity: number; p_value: number | undefined }
	message: (credits: Credits) => string
}

async function claimOf(achievement: AchievementPayload): Promise<Outcome<Claim>> {
	if (achievement.kind === "level") {
		const { skill, level } = achievement
		return ok({
			args: { p_skill: skill, p_level: level },
			message: (credits) => levelMessage(credits, skill, level)
		})
	}

	const { item_id, quantity } = achievement
	const item = await itemById(item_id)
	if (item.failure) return item
	const { name, price, tradeable } = item.data
	if (tradeable && price === null) return fail(422, `${name} has no price.`)
	const value = price === null ? null : price * quantity
	if (value !== null && !Number.isSafeInteger(value))
		return fail(422, "That drop is worth more than any real one.")
	return ok({
		args: { p_item: item_id, p_quantity: quantity, p_value: value ?? undefined },
		message: (credits) => dropMessage(credits, name, quantity, value)
	})
}

export const claimFailure = (error: DatabaseError) =>
	databaseFailure(error, "The achievement couldn't be checked.", {
		P0002: [404, "No open session for this account."],
		"42501": [403, "This account is banned."],
		"23514": [422, error.message ?? "The achievement was refused."],
		"22023": [422, error.message ?? "The achievement was refused."],
		"54000": [429, error.message ?? "Too many announcements this hour."]
	})

async function post(webhook: string, body: unknown) {
	try {
		const response = await fetch(webhook, {
			method: "POST",
			headers: { "Content-Type": "application/json", "User-Agent": USER_AGENT },
			body: JSON.stringify(body),
			redirect: "manual",
			signal: AbortSignal.timeout(TIMEOUT_MS)
		})
		const text = await response.text().catch(() => "")
		if (response.ok) return null
		return logError(`Discord answered ${response.status}.`, text.slice(0, 200))
	} catch (error) {
		return logError("Couldn't reach Discord.", error)
	}
}

export async function announce(caller: Caller, sessionId: string, achievement: AchievementPayload) {
	const webhook = achievementsWebhook(process.env.DISCORD_ACHIEVEMENTS_WEBHOOK_URL)
	if (!webhook) return fail(503, "Achievement announcements aren't set up.")

	const claim = await claimOf(achievement)
	if (claim.failure) return claim
	const { data, error } = await stats
		.rpc("claim_achievement", { p_user: caller.id, p_session: sessionId, ...claim.data.args })
		.single()
	if (error) return claimFailure(error)

	const credits: Credits = {
		authorDiscord: SNOWFLAKE.test(data.author_discord) ? data.author_discord : null,
		authorName: data.author_name ?? "unknown",
		title: data.title,
		url: data.url
	}
	const failed = await post(webhook, discordBody(claim.data.message(credits), credits))
	return failed ? fail(502, failed) : ok({ announced: true })
}
