import type { ElysiaApp } from "$src/index"
import { ipRateLimit, reply } from "$lib/request"
import { auth } from "$lib/auth"
import { impersonate } from "$lib/launcher"
import { authResponses, ImpersonateBody } from "$lib/types/collection"

export default (app: ElysiaApp) =>
	app
		.use(ipRateLimit(app, 10))
		.use(auth)
		.post(
			"/impersonate",
			async ({ caller, body }) => reply(await impersonate(caller, body.user.trim())),
			{
				auth: true,
				body: ImpersonateBody,
				detail: {
					tags: ["Admin"],
					summary: "Log in as another user",
					description:
						"Administrators only. Signs in as the user with this UUID or exact username and returns that user's new session as `{ username, access_token, refresh_token, expires_in }`. The login is recorded in `profiles.impersonations` before the session exists, and administrators can't be impersonated. Rate limit: 10 requests per minute per IP.",
					responses: authResponses({
						200: { description: "The user's session" },
						403: { description: "The caller isn't an administrator, or the user is one." },
						404: { description: "No such user, or the user has no email." }
					})
				}
			}
		)
