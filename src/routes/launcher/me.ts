import { Elysia } from "elysia"
import { ipRateLimit, reply } from "$lib/request"
import { auth } from "$lib/auth"
import { getMe } from "$lib/account"
import { authResponses } from "$lib/types/collection"

export const me = new Elysia({ prefix: "/launcher/me" })
	.use(ipRateLimit(60))
	.use(auth)
	.get("", async ({ caller }) => reply(await getMe(caller)), {
		auth: true,
		detail: {
			tags: ["Account"],
			summary: "Current account",
			description:
				"Username, role and balance in microcredits (1,000,000 = 1 CREDIT) of the signed in account, the minutes of balance a premium script needs to start, the minutes in the month that extra-session fees are quoted for, and the API version so old launchers can be told to update. Grants a referred account its referral gift first, once. Rate limit: 60 requests per minute per IP.",
			responses: authResponses({
				200: {
					description:
						"`{ username, role, microcredits, min_balance_minutes, minutes_per_month, api_version }`"
				}
			})
		}
	})
