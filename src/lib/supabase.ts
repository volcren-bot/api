import { createClient } from "@supabase/supabase-js"
import type { Database } from "./types/supabase"

const connect = (key: string, headers?: Record<string, string>) =>
	createClient<Database>(process.env.SUPABASE_URL, key, {
		auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
		global: { headers }
	})

export const supabaseAdmin = connect(process.env.SUPABASE_SERVICE_KEY)

export const anonClient = () => connect(process.env.SUPABASE_ANON_KEY)

export const asUser = (accessToken: string) =>
	connect(process.env.SUPABASE_ANON_KEY, { Authorization: `Bearer ${accessToken}` })

const verifier = anonClient()

export async function verifyToken(accessToken: string) {
	const { data, error } = await verifier.auth.getClaims(accessToken)
	return (!error && data?.claims.sub) || null
}

export const payments = supabaseAdmin.schema("payments")
export const stats = supabaseAdmin.schema("stats")
export const scripts = supabaseAdmin.schema("scripts")
export const profiles = supabaseAdmin.schema("profiles")
export const feedback = supabaseAdmin.schema("feedback")
export const webhooks = supabaseAdmin.schema("webhooks")
