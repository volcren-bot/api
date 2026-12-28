import { createClient } from "@supabase/supabase-js"
import type { Database } from "./types/supabase"

const authOptions = {
	auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
}

export const supabaseAdmin = createClient<Database>(
	process.env.SUPABASE_URL,
	process.env.SUPABASE_SERVICE_KEY,
	authOptions
)

const supabaseAnon = createClient<Database>(
	process.env.SUPABASE_URL,
	process.env.SUPABASE_ANON_KEY,
	authOptions
)

export const signInClient = () =>
	createClient<Database>(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, authOptions)

const asUser = (accessToken: string) =>
	createClient<Database>(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
		...authOptions,
		global: { headers: { Authorization: `Bearer ${accessToken}` } }
	})

export const userScripts = (accessToken: string) => asUser(accessToken).schema("scripts")

export const userInfo = (accessToken: string) => asUser(accessToken).schema("info")

export const userFeedback = (accessToken: string) => asUser(accessToken).schema("feedback")

export async function verifyToken(accessToken: string) {
	const { data, error } = await supabaseAnon.auth.getClaims(accessToken)
	return (!error && data?.claims.sub) || null
}

export const payments = supabaseAdmin.schema("payments")
export const stats = supabaseAdmin.schema("stats")
export const scripts = supabaseAdmin.schema("scripts")
export const profiles = supabaseAdmin.schema("profiles")
export const feedback = supabaseAdmin.schema("feedback")
export const webhooks = supabaseAdmin.schema("webhooks")
