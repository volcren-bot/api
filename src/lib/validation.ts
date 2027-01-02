import { Constants, type Database } from "./types/supabase"

export type Role = Database["profiles"]["Enums"]["roles"]

export const MAX_REPORT_MINUTES = 5

export function reportedMinutes(claimed: number, elapsedMs: number) {
	const elapsedMinutes = (elapsedMs + 5000) / 60000
	return Math.max(0, Math.min(claimed, elapsedMinutes, MAX_REPORT_MINUTES))
}

const SHARE_CODE = /^[0-9a-f]{64}$/

export function normalizeShareCode(input: string) {
	const code = input.trim().toLowerCase()
	return SHARE_CODE.test(code) ? code : null
}

const ROLES = Constants.profiles.Enums.roles

export const roleAtLeast = (role: Role, minimum: Role) =>
	ROLES.indexOf(role) >= ROLES.indexOf(minimum)
