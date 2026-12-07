import { fail, internalError, logError, ok, type Failure } from "./request"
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
const MAX_DELAY_MS = 60 * 60 * 1000
const DISCORD_HOST = /^(canary\.|ptb\.)?discord(app)?\.com$/
const SNOWFLAKE = /^\d{1,20}$/
const SUPPRESS_EMBEDS = 1 << 2

export interface Item {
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

export function escapeMarkdown(text: string) {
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
	userDiscord: string | null
	authorDiscord: string | null
	authorName: string
	title: string
	url: string
}

function signature(credits: Credits) {
	const author =
		credits.authorDiscord && SNOWFLAKE.test(credits.authorDiscord)
			? `<@${credits.authorDiscord}>`
			: escapeMarkdown(credits.authorName)
	const link = `${SITE_URL}/scripts/${encodeURIComponent(credits.url)}`
	return `using VOLCREN's [${escapeMarkdown(credits.title)}](${link}) by **${author}**.`
}

function who(credits: Credits) {
	return credits.userDiscord ? `**<@${credits.userDiscord}>**` : "A VOLCREN user"
}

export function levelMessage(credits: Credits, skill: string, level: number) {
	const reached =
		credits.userDiscord && level < 99 ? `a level in **${skill}**` : `**${level} ${skill}**`
	return `${who(credits)} got ${reached} ${signature(credits)}`
}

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
	return `${who(credits)} got ${drop}${worth} ${signature(credits)}`
}

export function discordBody(content: string, credits: Credits) {
	const users = [credits.userDiscord, credits.authorDiscord].filter(
		(id): id is string => !!id && SNOWFLAKE.test(id)
	)
	return {
		content,
		allowed_mentions: { parse: [], users: [...new Set(users)] },
		flags: SUPPRESS_EMBEDS
	}
}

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

async function itemById(id: number): Promise<Item | Failure> {
	const tradeable = await tradeableItems()
	if (!tradeable) return { code: 502, error: "The item prices couldn't be loaded." }
	const item = tradeable.get(id)
	if (item) return item
	try {
		const name = await untradeableName(id)
		return name
			? { name, price: null, tradeable: false }
			: { code: 422, error: `Item ${id} isn't known.` }
	} catch (error) {
		return { code: 502, error: logError("Couldn't look up an item on the wiki.", error) }
	}
}

export function mapClaimError(error: { code?: string; message?: string }): Failure {
	switch (error.code) {
		case "P0002":
			return { code: 404, error: "No open session for this account." }
		case "42501":
			return { code: 403, error: "This account is banned." }
		case "23514":
		case "22023":
			return { code: 422, error: error.message ?? "The achievement was refused." }
		case "54000":
			return { code: 429, error: error.message ?? "Too many announcements this hour." }
		default:
			return internalError("The achievement couldn't be checked.", error)
	}
}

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
	if (!webhook) return fail({ code: 503, error: "Achievement announcements aren't set up." })

	let item: Item | null = null
	let value: number | null = null
	if (achievement.kind === "drop") {
		const found = await itemById(achievement.item_id)
		if ("code" in found) return fail(found)
		item = found
		if (item.tradeable) {
			if (item.price === null) return fail({ code: 422, error: `${item.name} has no price.` })
			value = item.price * achievement.quantity
			if (!Number.isSafeInteger(value))
				return fail({ code: 422, error: "That drop is worth more than any real one." })
		}
	}

	const { data, error } = await stats.rpc(
		"claim_achievement",
		achievement.kind === "level"
			? {
					p_user: caller.id,
					p_session: sessionId,
					p_skill: achievement.skill,
					p_level: achievement.level
				}
			: {
					p_user: caller.id,
					p_session: sessionId,
					p_item: achievement.item_id,
					p_quantity: achievement.quantity,
					p_value: value ?? undefined
				}
	)
	if (error) return fail(mapClaimError(error))
	const row = data?.[0]
	if (!row) return fail(internalError("The claim returned no row.", { user: caller.id }))
	if (achievement.named && (!row.user_discord || !SNOWFLAKE.test(row.user_discord)))
		return fail(internalError("The account has no Discord id to mention.", { user: caller.id }))

	const credits: Credits = {
		userDiscord: achievement.named ? row.user_discord : null,
		authorDiscord: row.author_discord ?? null,
		authorName: row.author_name ?? "unknown",
		title: row.title,
		url: row.url
	}
	const content =
		achievement.kind === "level"
			? levelMessage(credits, achievement.skill, achievement.level)
			: dropMessage(credits, (item as Item).name, achievement.quantity, value)
	const body = discordBody(content, credits)
	if (achievement.named) {
		setTimeout(() => void post(webhook, body), Math.random() * MAX_DELAY_MS)
		return ok({ delayed: true })
	}
	const failed = await post(webhook, body)
	if (failed) return fail({ code: 502, error: failed })
	return ok({ delayed: false })
}
