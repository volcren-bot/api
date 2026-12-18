import { t, type Static } from "elysia"
import { Constants } from "./supabase"

export const UuidParams = t.Object({
	id: t.String({ format: "uuid", error: "ID must be a valid UUID." })
})

export const AuthHeaders = t.Object({
	authorization: t.String({
		description: "Supabase access token",
		examples: ["Bearer abcdef012345..."],
		error: "Authorization header is missing."
	})
})

export const MAX_LISTED = 200

export const ScriptsQuery = t.Object({
	q: t.Optional(t.String({ maxLength: 100, description: "Search the title and description" })),
	category: t.Optional(
		t.Union(
			Constants.scripts.Enums.category.map((category) => t.Literal(category)),
			{ description: "Only scripts in this category", error: "Unknown category." }
		)
	),
	community: t.Optional(
		t.BooleanString({
			description: "Tester+ only: list every community script the account can see"
		})
	),
	offset: t.Optional(
		t.Numeric({
			minimum: 0,
			maximum: MAX_LISTED,
			multipleOf: 1,
			description: "Skip this many scripts of the list",
			error: `offset must be a whole number from 0 to ${MAX_LISTED}.`
		})
	),
	limit: t.Optional(
		t.Numeric({
			minimum: 1,
			maximum: MAX_LISTED,
			multipleOf: 1,
			description: `Return at most this many scripts (default ${MAX_LISTED})`,
			error: `limit must be a whole number from 1 to ${MAX_LISTED}.`
		})
	)
})

export type ScriptsFilter = Static<typeof ScriptsQuery>

/** The documented answers of a signed-in endpoint: the ones every such endpoint gives, then its own. */
export const authResponses = (own: Record<number, { description: string }>) => ({
	401: { description: "The token is missing, invalid or expired. Refresh it and retry." },
	403: { description: "The account is banned or deleted." },
	429: { description: "You are rate limited." },
	...own
})

export const StatsSchema = t.Object({
	experience: t.Number({ minimum: 0, description: "Experience gained since the last heartbeat" }),
	gold: t.Number({ description: "Gold gained since the last heartbeat, can be negative" }),
	minutes: t.Number({
		minimum: 0,
		maximum: 60,
		description: "Minutes of runtime the report covers, as measured by the launcher"
	}),
	custom: t.Optional(
		t.Array(t.Number(), {
			maxItems: 32,
			description: "Custom tracker deltas, in the order of the script's trackers"
		})
	)
})

export type StatsPayload = Static<typeof StatsSchema>

export const HeartbeatBody = t.Object({ stats: t.Optional(StatsSchema) })
export const RedeemBody = t.Object({
	code: t.String({
		minLength: 1,
		maxLength: 128,
		description: "The share code, 64 hex digits"
	})
})
export const ImpersonateBody = t.Object({
	user: t.String({ minLength: 1, maxLength: 64, description: "The user's UUID or exact username" })
})
export const StartBody = t.Object({
	script_id: t.String({ format: "uuid", error: "script_id must be a valid UUID." })
})

export const ReadMessagesBody = t.Object({
	up_to: t.Integer({ minimum: 1, description: "The highest `activity` the inbox showed" })
})

export const MessageParams = t.Object({
	id: t.Numeric({ minimum: 1, multipleOf: 1, error: "ID must be a message id." })
})

export const MessageReplyBody = t.Object({
	body: t.String({
		minLength: 1,
		maxLength: 4000,
		description: "The reply, at most 4000 characters"
	})
})

export const ScoreBody = t.Object({
	score: t.Integer({ minimum: 1, maximum: 10, description: "1 (worst) to 10 (best)" })
})

const ReportKind = t.Union(
	Constants.feedback.Enums.report_kind.map((kind) => t.Literal(kind)),
	{ description: "`bug`, or `feature` for a feature request" }
)

const ReportAttachments = {
	log: t.Optional(
		t.String({ maxLength: 262144, description: "The log, at most 256 KiB; keep the tail" })
	),
	agent_log: t.Optional(
		t.String({
			maxLength: 262144,
			description: "The log of the agent in the game client, at most 256 KiB; keep the tail"
		})
	),
	snapshot: t.Optional(
		t.Record(t.String(), t.Unknown(), {
			description: "Game state when it happened, at most 48 KiB as JSON"
		})
	),
	diagnostics: t.Optional(
		t.Record(t.String(), t.Unknown(), {
			description:
				"Loader, lib, agent and client versions, and optionally OS and hardware, at most 12 KiB as JSON"
		})
	)
}

export const ReportBody = t.Object({
	kind: ReportKind,
	target: t.Union([t.Literal("script"), t.Literal("sdk"), t.Literal("client")], {
		description: "What the report is about: the run's script, the SDK or the client"
	}),
	description: t.String({
		maxLength: 2000,
		default: "",
		description:
			"What went wrong or what is wanted, at most 2000 characters; a feature request needs one"
	}),
	...ReportAttachments,
	settings: t.Optional(
		t.Record(t.String(), t.Unknown(), {
			description: "The script settings the run used, at most 12 KiB as JSON"
		})
	)
})

export type ReportPayload = Static<typeof ReportBody>

export const ClientReportBody = t.Object({
	kind: ReportKind,
	description: t.String({
		minLength: 1,
		maxLength: 2000,
		description: "What went wrong or what is wanted, at most 2000 characters"
	}),
	...ReportAttachments
})

export type ClientReportPayload = Static<typeof ClientReportBody>

export const SKILLS = [
	"Attack",
	"Defence",
	"Strength",
	"Hitpoints",
	"Ranged",
	"Prayer",
	"Magic",
	"Cooking",
	"Woodcutting",
	"Fletching",
	"Fishing",
	"Firemaking",
	"Crafting",
	"Smithing",
	"Mining",
	"Herblore",
	"Agility",
	"Thieving",
	"Slayer",
	"Farming",
	"Runecraft",
	"Hunter",
	"Construction",
	"Sailing"
] as const

const MAX_INT = 2147483647

export const AchievementBody = t.Union(
	[
		t.Object(
			{
				kind: t.Literal("level"),
				skill: t.Union(
					SKILLS.map((skill) => t.Literal(skill)),
					{ description: "The skill, named as the game names it" }
				),
				level: t.Integer({ minimum: 1, maximum: 99, description: "The level reached" }),
				named: t.Boolean({
					description: "Mention the account's Discord user instead of posting anonymously"
				})
			},
			{ additionalProperties: false }
		),
		t.Object(
			{
				kind: t.Literal("drop"),
				item_id: t.Integer({ minimum: 1, maximum: MAX_INT, description: "The item's id" }),
				quantity: t.Integer({ minimum: 1, maximum: MAX_INT, description: "How many dropped" }),
				named: t.Boolean({
					description: "Mention the account's Discord user instead of posting anonymously"
				})
			},
			{ additionalProperties: false }
		)
	],
	{
		error:
			"An achievement is a level ({ kind, skill, level, named }) or a drop ({ kind, item_id, quantity, named })."
	}
)

export type AchievementPayload = Static<typeof AchievementBody>
