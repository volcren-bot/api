import { expect, test } from "bun:test"
import { repeat } from "./repeat"

test("repeat never overlaps runs and survives one that fails", async () => {
	let running = 0
	let most = 0
	let runs = 0
	const timer = repeat(5, "The test task failed.", async () => {
		most = Math.max(most, ++running)
		runs++
		await Bun.sleep(12)
		running--
		if (runs === 1) throw new Error("first run")
	})
	await Bun.sleep(80)
	clearInterval(timer)
	expect(most).toBe(1)
	expect(runs).toBeGreaterThan(1)
})
