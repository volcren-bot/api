import { checkRevision, newestRelease } from "./checker"
import { repeat } from "./repeat"
import { logError } from "./request"
import { scripts } from "./supabase"

const SWEEP_EVERY_MS = 5 * 60_000
const PAGE = 200

async function sweep() {
	const release = await newestRelease()
	const { data: stale, error } = await scripts.rpc("live_revisions_to_check", {
		p_injector: release.version,
		p_limit: PAGE
	})
	if (error) throw error
	let failed = 0
	for (const { id, revision } of stale) {
		try {
			const result = await checkRevision(id, revision, { release })
			if (result.problems.length) failed++
		} catch (e) {
			logError(`Couldn't check revision ${revision} of ${id}.`, e)
		}
	}
	if (stale.length)
		console.log(
			`checked ${stale.length} live revisions against injector ${release.version}, ${failed} stay on their pin`
		)
}

export const startSweeps = () => repeat(SWEEP_EVERY_MS, "The script check sweep failed.", sweep)
