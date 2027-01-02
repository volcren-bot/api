declare global {
	namespace NodeJS {
		interface ProcessEnv {
			[key: string]: string | undefined
			SUPABASE_URL: string
			SUPABASE_ANON_KEY: string
			SUPABASE_SERVICE_KEY: string
			HOST: string | undefined
			PORT: string | undefined
			DISCORD_ACHIEVEMENTS_WEBHOOK_URL: string | undefined
			CHECKER_DIR: string | undefined
			NODE_ENV: "development" | "production"
		}
	}
}

export {}
