import { logError } from "./request"

export function repeat(everyMs: number, failure: string, task: () => Promise<void>) {
	let running = false
	const run = async () => {
		if (running) return
		running = true
		try {
			await task()
		} catch (error) {
			logError(failure, error)
		} finally {
			running = false
		}
	}
	void run()
	return setInterval(run, everyMs)
}
