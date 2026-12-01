import { t } from "elysia"
import type { ElysiaApp } from "$src/index"
import { ipRateLimit, reply } from "$lib/request"
import { checkRequested } from "$lib/revisions"

const RevisionParams = t.Object({
	id: t.String({ format: "uuid", error: "ID must be a valid UUID." }),
	revision: t.Numeric({ minimum: 1, multipleOf: 1, error: "The revision must be a whole number." })
})

export default (app: ElysiaApp) =>
	app
		.use(ipRateLimit(app, 10))
		.post(
			":id/revisions/:revision/check",
			async ({ headers, params: { id, revision } }) =>
				reply(await checkRequested(headers.authorization, id, revision)),
			{
				params: RevisionParams,
				detail: {
					tags: ["Revisions"],
					summary: "Check a pending or the running revision",
					description:
						"Type-checks a pending revision, or the live revision sessions run, against the newest release's SDK, compiles it and resolves its requires with that release's injector, and records the result. A pending revision needs a pass before `publish_version` lets it go live. The revision sessions run moves its pin to the newest release when it passes, even when its manifest turns `auto_forward` off, and stays on its pin when it fails. Takes the access token of the script's author or a moderator, or the script's deploy token. `passed` is whether it passed; `injector` is the release it was checked against; `problems` lists what failed as `{ file, line, column, message }`. Rate limit: 10 requests per minute per IP.",
					security: [{ bearerAuth: [] }],
					responses: {
						200: { description: "`{ passed, injector, problems }`" },
						401: { description: "Missing, invalid or expired token." },
						403: { description: "Not the script's author or a moderator, or a banned account." },
						404: { description: "No such revision." },
						409: { description: "The revision is neither pending nor the one sessions run." },
						502: { description: "The check couldn't run. Nothing was recorded." }
					}
				}
			}
		)
