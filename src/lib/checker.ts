import { createHash, randomUUID } from "node:crypto"
import { chmod, mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { basename, dirname, join, relative, resolve } from "node:path"
import { scripts, supabaseAdmin } from "./supabase"
import { unzip } from "./zip"

export const LUAU_VERSION = "0.742"
const LUAU_SHA256 = "152058b98c60ff1f5b5ec9bca0b8eb37793cae161dd3a05608cc3d8738ba1a4d"
const LUAU_URL = `https://github.com/luau-lang/luau/releases/download/${LUAU_VERSION}/luau-ubuntu.zip`

const CHECK_TIMEOUT_MS = 60_000
const MAX_OUTPUT_BYTES = 1024 * 1024
const MAX_ARCHIVE_BYTES = 64 * 1024 * 1024
const MAX_PROBLEMS = 100
const MAX_MESSAGE_CHARS = 1000
const MAX_PROBLEMS_BYTES = 60 * 1024
const COUNTED_KINDS = new Set(["TypeError", "SyntaxError", "CompileError", "RequireError"])
const STRICT_HEADER = /^\s*--!strict\b/

export type Problem = {
	file: string
	line: number
	column: number
	message: string
}

export interface Release {
	version: string
	build: number
	sdk: { path: string; sha256: string }
	checker: { path: string; sha256: string }
}

export interface CheckResult {
	injector: string
	problems: Problem[]
}

export interface SourceFile {
	name: string
	text: string
}

const root = () => process.env.CHECKER_DIR ?? join(tmpdir(), "volcren-checker")

const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex")

async function download(url: string) {
	const response = await fetch(url)
	if (!response.ok) throw new Error(`${url} answered ${response.status}`)
	return new Uint8Array(await response.arrayBuffer())
}

async function bucketFile(bucket: string, path: string) {
	const { data, error } = await supabaseAdmin.storage.from(bucket).download(path)
	if (error || !data) throw new Error(`couldn't download ${bucket}/${path}: ${error?.message}`)
	return new Uint8Array(await data.arrayBuffer())
}

async function writeTree(dir: string, files: { name: string; bytes: Uint8Array | string }[]) {
	for (const file of files) {
		const path = resolve(dir, file.name)
		if (relative(dir, path).startsWith("..")) throw new Error(`unsafe path ${file.name}`)
		await mkdir(dirname(path), { recursive: true })
		await writeFile(path, file.bytes)
	}
}

async function install(final: string, fill: (dir: string) => Promise<void>) {
	const staging = `${final}.${randomUUID()}`
	await rm(staging, { recursive: true, force: true })
	await mkdir(staging, { recursive: true })
	await fill(staging)
	await rm(final, { recursive: true, force: true })
	await rename(staging, final)
}

let analyzer: Promise<string> | null = null

function analyzerPath() {
	analyzer ??= (async () => {
		const dir = join(root(), `luau-${LUAU_VERSION}`)
		const bin = join(dir, "luau-analyze")
		if (await Bun.file(bin).exists()) return bin
		const archive = await download(LUAU_URL)
		if (sha256(archive) !== LUAU_SHA256)
			throw new Error("luau-ubuntu.zip doesn't match its pinned checksum")
		const entry = unzip(archive, MAX_ARCHIVE_BYTES).find((e) => e.name === "luau-analyze")
		if (!entry) throw new Error("luau-ubuntu.zip has no luau-analyze")
		await install(dir, async (staging) => {
			await writeFile(join(staging, "luau-analyze"), entry.bytes)
			await chmod(join(staging, "luau-analyze"), 0o755)
		})
		return bin
	})().catch((error) => {
		analyzer = null
		throw error
	})
	return analyzer
}

const SAFE_PATH = (path: unknown) =>
	typeof path === "string" &&
	path !== "" &&
	path.split("/").every((part) => part !== "" && part !== "..")

const SAFE_FILE = (file: { path?: unknown; sha256?: unknown } | undefined) =>
	SAFE_PATH(file?.path) && typeof file?.sha256 === "string" && /^[0-9a-fA-F]{64}$/.test(file.sha256)

export function parseRelease(value: unknown): Release {
	const release = value as Partial<Release> | null
	if (
		!release ||
		typeof release.version !== "string" ||
		!/^[0-9A-Za-z.-]{1,64}$/.test(release.version) ||
		!Number.isSafeInteger(release.build) ||
		(release.build as number) <= 0 ||
		!SAFE_FILE(release.sdk) ||
		!SAFE_FILE(release.checker)
	)
		throw new Error("latest.json has no usable release with an SDK and a checker")
	return {
		version: release.version,
		build: release.build as number,
		sdk: release.sdk as Release["sdk"],
		checker: release.checker as Release["checker"]
	}
}

export async function newestRelease() {
	const bytes = await bucketFile("client", "latest.json")
	return parseRelease(JSON.parse(new TextDecoder().decode(bytes)))
}

const sdks = new Map<string, Promise<string>>()

function sdkDir(release: Release) {
	let dir = sdks.get(release.version)
	if (!dir) {
		dir = (async () => {
			const final = join(root(), "sdk", release.version)
			if (await Bun.file(join(final, ".luaurc")).exists()) return final
			const archive = await bucketFile("client", release.sdk.path)
			if (sha256(archive) !== release.sdk.sha256.toLowerCase())
				throw new Error(`the SDK of ${release.version} doesn't match its checksum`)
			const entries = unzip(archive, MAX_ARCHIVE_BYTES)
			if (!entries.some((entry) => entry.name === ".luaurc"))
				throw new Error(`the SDK of ${release.version} has no .luaurc`)
			await install(final, (staging) => writeTree(staging, entries))
			return final
		})().catch((error) => {
			sdks.delete(release.version)
			throw error
		})
		sdks.set(release.version, dir)
	}
	return dir
}

const checkers = new Map<string, Promise<string>>()

function checkerPath(release: Release) {
	let bin = checkers.get(release.version)
	if (!bin) {
		bin = (async () => {
			const dir = join(root(), "checker", release.version)
			const path = join(dir, "injector")
			if (await Bun.file(path).exists()) return path
			const bytes = await bucketFile("client", release.checker.path)
			if (sha256(bytes) !== release.checker.sha256.toLowerCase())
				throw new Error(`the checker of ${release.version} doesn't match its checksum`)
			await install(dir, async (staging) => {
				await writeFile(join(staging, "injector"), bytes)
				await chmod(join(staging, "injector"), 0o755)
			})
			return path
		})().catch((error) => {
			checkers.delete(release.version)
			throw error
		})
		checkers.set(release.version, bin)
	}
	return bin
}

const additionalData = (scriptId: string, revision: number, name: string) =>
	new TextEncoder().encode(`volcren:${scriptId}/${String(revision).padStart(9, "0")}/${name}`)

export async function decryptFile(
	sealed: Uint8Array,
	keyHex: string,
	scriptId: string,
	revision: number,
	name: string
) {
	const key = Uint8Array.from(keyHex.match(/../g) ?? [], (byte) => parseInt(byte, 16))
	const aes = await crypto.subtle.importKey("raw", key, "AES-GCM", false, ["decrypt"])
	const plain = await crypto.subtle.decrypt(
		{
			name: "AES-GCM",
			iv: sealed.slice(0, 12),
			additionalData: additionalData(scriptId, revision, name)
		},
		aes,
		sealed.slice(12)
	)
	return new TextDecoder().decode(plain)
}

export async function revisionSources(scriptId: string, revision: number, files: string[]) {
	const { data: keyRow, error } = await scripts
		.from("version_keys")
		.select("key")
		.eq("id", scriptId)
		.eq("revision", revision)
		.maybeSingle()
	if (error) throw new Error(`couldn't read the revision key: ${error.message}`)
	const key = keyRow ? keyRow.key.replace(/^\\x/, "") : null
	const folder = `${scriptId}/${String(revision).padStart(9, "0")}`
	return Promise.all(
		files
			.filter((name) => name.endsWith(".luau"))
			.map(async (name) => {
				const bytes = await bucketFile("scripts", `${folder}/${name}`)
				const text = key
					? await decryptFile(bytes, key, scriptId, revision, name)
					: new TextDecoder().decode(bytes)
				return { name, text }
			})
	)
}

const DIAGNOSTIC = /^(.+?)\((\d+),(\d+)\): (\w+): (.*)$/

export function parseDiagnostics(output: string, runDir: string, files: string[]): Problem[] {
	const known = new Set(files)
	const problems: (Problem & { counted: boolean })[] = []
	let current: (Problem & { counted: boolean }) | null = null
	for (const line of output.split("\n")) {
		const match = DIAGNOSTIC.exec(line)
		if (match) {
			const [, path, row, column, kind, message] = match
			const name = relative(runDir, resolve(runDir, path)).split("\\").join("/")
			current = known.has(name)
				? {
						file: name,
						line: Number(row),
						column: Number(column),
						message,
						counted: COUNTED_KINDS.has(kind)
					}
				: null
			if (current) problems.push(current)
		} else if (current && line.trim()) {
			current.message += `\n${line}`
		}
	}
	const seen = new Set<string>()
	return problems
		.filter((p) => p.counted)
		.map(({ file, line, column, message }) => ({
			file,
			line,
			column,
			message:
				message.length > MAX_MESSAGE_CHARS ? `${message.slice(0, MAX_MESSAGE_CHARS)}…` : message
		}))
		.filter((p) => {
			const key = `${p.file}:${p.line}:${p.column}:${p.message}`
			if (seen.has(key)) return false
			seen.add(key)
			return true
		})
}

export function headerProblems(sources: SourceFile[]): Problem[] {
	return sources
		.filter((source) => !STRICT_HEADER.test(source.text))
		.map((source) => ({
			file: source.name,
			line: 1,
			column: 1,
			message: "Every file starts with --!strict."
		}))
}

export function capProblems(problems: Problem[]): Problem[] {
	const kept: Problem[] = []
	let bytes = 2
	for (const problem of problems.slice(0, MAX_PROBLEMS)) {
		bytes += JSON.stringify(problem).length + 1
		if (bytes > MAX_PROBLEMS_BYTES) break
		kept.push(problem)
	}
	return kept
}

async function readCapped(stream: ReadableStream<Uint8Array>) {
	const chunks: Uint8Array[] = []
	let size = 0
	for await (const chunk of stream) {
		if (size >= MAX_OUTPUT_BYTES) continue
		chunks.push(chunk.subarray(0, MAX_OUTPUT_BYTES - size))
		size += chunk.byteLength
	}
	return new TextDecoder().decode(Buffer.concat(chunks))
}

async function runTool(command: string[], runDir: string, names: string[]) {
	const child = Bun.spawn(command, {
		cwd: runDir,
		stdout: "pipe",
		stderr: "pipe",
		timeout: CHECK_TIMEOUT_MS,
		killSignal: "SIGKILL"
	})
	const [stdout, stderr] = await Promise.all([readCapped(child.stdout), readCapped(child.stderr)])
	const code = await child.exited
	if (child.signalCode)
		return [
			{
				file: names[0],
				line: 1,
				column: 1,
				message: "The check took too long and was stopped."
			}
		]
	const output = `${stdout}\n${stderr}`
	if (code !== 0 && !output.split("\n").some((line) => DIAGNOSTIC.test(line)))
		throw new Error(`${basename(command[0])} exited with ${code}: ${output.trim().slice(0, 2000)}`)
	return parseDiagnostics(output, runDir, names)
}

async function analyze(release: Release, sources: SourceFile[]): Promise<Problem[]> {
	if (!sources.length)
		return [{ file: "", line: 1, column: 1, message: "The revision has no .luau file." }]
	const [analyzer, sdk, checker] = await Promise.all([
		analyzerPath(),
		sdkDir(release),
		checkerPath(release)
	])
	await mkdir(join(root(), "runs"), { recursive: true })
	const runDir = await mkdtemp(join(root(), "runs", "check-"))
	try {
		await writeTree(
			runDir,
			sources.map((source) => ({ name: source.name, bytes: source.text }))
		)
		await writeFile(
			join(runDir, ".luaurc"),
			JSON.stringify({ aliases: { volcren: join(sdk, "modules") } })
		)
		const names = sources.map((source) => source.name)
		const [compiled, typed] = await Promise.all([
			runTool([checker, "check", ...names], runDir, names),
			runTool([analyzer, "--mode=strict", ...names], runDir, names)
		])
		return [...headerProblems(sources), ...compiled, ...typed]
	} finally {
		await rm(runDir, { recursive: true, force: true })
	}
}

let queue: Promise<unknown> = Promise.resolve()

function serially<T>(task: () => Promise<T>): Promise<T> {
	const next = queue.then(task, task)
	queue = next.catch(() => undefined)
	return next
}

function stopwatch() {
	const laps: string[] = []
	let last = performance.now()
	return {
		laps,
		lap(name: string) {
			const now = performance.now()
			laps.push(`${name} ${((now - last) / 1000).toFixed(1)} s`)
			last = now
		}
	}
}

export function checkRevision(
	scriptId: string,
	revision: number,
	{ release: given, requested = false }: { release?: Release; requested?: boolean } = {}
): Promise<CheckResult> {
	const watch = stopwatch()
	const check = async () => {
		watch.lap("queue")
		const { data: version, error } = await scripts
			.from("versions")
			.select("files")
			.eq("id", scriptId)
			.eq("revision", revision)
			.single()
		if (error)
			throw new Error(`couldn't read revision ${revision} of ${scriptId}: ${error.message}`)
		const release = given ?? (await newestRelease())
		const { error: registerErr } = await scripts.rpc("register_injector", {
			p_version: release.version,
			p_build: release.build
		})
		if (registerErr)
			throw new Error(`couldn't register injector ${release.version}: ${registerErr.message}`)
		watch.lap("release")
		const sources = await revisionSources(scriptId, revision, version.files)
		watch.lap(`${sources.length} files`)
		const problems = capProblems(await analyze(release, sources))
		watch.lap("tools")
		const { error: recordErr } = await scripts.rpc("record_check", {
			p_script: scriptId,
			p_revision: revision,
			p_injector: release.version,
			p_problems: problems.length ? problems : null,
			p_requested: requested
		})
		if (recordErr) throw new Error(`couldn't record the check: ${recordErr.message}`)
		watch.lap("record")
		return { injector: release.version, problems }
	}
	return serially(() =>
		check().finally(() => {
			console.log(`check of revision ${revision} of ${scriptId}: ${watch.laps.join(", ")}`)
		})
	)
}
