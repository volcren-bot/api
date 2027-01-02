import { scripts, supabaseAdmin } from "./supabase"

const SIGNED_URL_SECONDS = 60

export const revisionFolder = (scriptId: string, revision: number) =>
	`${scriptId}/${String(revision).padStart(9, "0")}`

export const hexKey = (bytea: string) => bytea.replace(/^\\x/, "")

export async function revisionKey(scriptId: string, revision: number) {
	const { data, error } = await scripts
		.from("version_keys")
		.select("key")
		.eq("id", scriptId)
		.eq("revision", revision)
		.maybeSingle()
	if (error) throw new Error(`couldn't read the revision key: ${error.message}`)
	return data && hexKey(data.key)
}

export async function signedFiles(scriptId: string, revision: number, names: string[]) {
	const folder = revisionFolder(scriptId, revision)
	const { data, error } = await supabaseAdmin.storage.from("scripts").createSignedUrls(
		names.map((name) => `${folder}/${name}`),
		SIGNED_URL_SECONDS
	)
	if (error) throw error
	return data.map(({ signedUrl, error }, i) => {
		if (error || !signedUrl) throw new Error(`couldn't sign ${folder}/${names[i]}: ${error}`)
		return { name: names[i], url: signedUrl }
	})
}

export async function bucketFile(bucket: string, path: string) {
	const { data, error } = await supabaseAdmin.storage.from(bucket).download(path)
	if (error) throw new Error(`couldn't download ${bucket}/${path}: ${error.message}`)
	return new Uint8Array(await data.arrayBuffer())
}
