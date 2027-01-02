import { createHash, randomUUID } from "node:crypto"
import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { basename, dirname, join, relative, resolve } from "node:path"
import { bucketFile, revisionFolder, revisionKey } from "./storage"
import { scripts } from "./supabase"
import { unzip } from "./zip"

const LUAU_VERSION = "0.742"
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

type Problem = {
	file: string
	line: number
	column: number
	message: string
}

interface ReleaseFile {
	path: string
	sha256: string
}

interface Release {
	version: string
	build: number
	sdk: ReleaseFile
	checker: ReleaseFile
}

interface CheckResult {
	injector: string
	problems: Problem[]
}

interface SourceFile {
	name: string
	text: string
}

const root = () => process.env.CHECKER_DIR ?? join(tmpdir(), "volcren-checker")

function verified(bytes: Uint8Array, sha256: string, name: string) {
	if (createHash("sha256").update(bytes).digest("hex") !== sha256.toLowerCase())
		throw new Error(`${name} doesn't match its checksum`)
	return bytes
}

const releaseFile = async ({ path, sha256 }: ReleaseFile) =>
	verified(await bucketFile("client", path), sha256, path)

async function writeTree(dir: string, files: { name: string; bytes: Uint8Array | string }[]) {
	for (const file of files) {
		const path = resolve(dir, file.name)
		if (relative(dir, path).startsWith("..")) throw new Error(`unsafe path ${file.name}`)
		await mkdir(dirname(path), { recursive: true })
		await writeFile(path, file.bytes)
	}
}

const writeExecutable = (path: string, bytes: Uint8Array) => writeFile(path, bytes, { mode: 0o755 })

const installs = new Map<string, Promise<string>>()

function installed(name: string, marker: string, fill: (dir: string) => Promise<void>) {
	let ready = installs.get(name)
	if (!ready) {
		const dir = join(root(), name)
		ready = (async () => {
			if (await Bun.file(join(dir, marker)).exists()) return dir
			const staging = `${dir}.${randomUUID()}`
			await mkdir(staging, { recursive: true })
			await fill(staging)
			await rm(dir, { recursive: true, force: true })
			await rename(staging, dir)
			return dir
		})().catch((error) => {
			installs.delete(name)
			throw error
		})
		installs.set(name, ready)
	}
	return ready
}

const analyzerDir = () =>
	installed(`luau-${LUAU_VERSION}`, "luau-analyze", async (dir) => {
		const response = await fetch(LUAU_URL)
		if (!response.ok) throw new Error(`${LUAU_URL} answered ${response.status}`)
		const archive = verified(await response.bytes(), LUAU_SHA256, "luau-ubuntu.zip")
		const entry = unzip(archive, MAX_ARCHIVE_BYTES).find((e) => e.name === "luau-analyze")
		if (!entry) throw new Error("luau-ubuntu.zip has no luau-analyze")
		await writeExecutable(join(dir, "luau-analyze"), entry.bytes)
	})

const sdkDir = ({ version, sdk }: Release) =>
	installed(join("sdk", version), ".luaurc", async (dir) => {
		const entries = unzip(await releaseFile(sdk), MAX_ARCHIVE_BYTES)
		if (!entries.some((entry) => entry.name === ".luaurc"))
			throw new Error(`the SDK of ${version} has no .luaurc`)
		await writeTree(dir, entries)
	})

const checkerDir = ({ version, checker }: Release) =>
	installed(join("checker", version), "injector", async (dir) =>
		writeExecutable(join(dir, "injector"), await releaseFile(checker))
	)

const safeFile = (file: Partial<ReleaseFile> | undefined): file is ReleaseFile =>
	typeof file?.path === "string" &&
	file.path.split("/").every((part) => part !== "" && part !== "..") &&
	typeof file.sha256 === "string" &&
	/^[0-9a-fA-F]{64}$/.test(file.sha256)

export function parseRelease(value: unknown): Release {
	const { version, build, sdk, checker } = (value ?? {}) as Partial<Release>
	if (
		typeof version !== "string" ||
		!/^[0-9A-Za-z.-]{1,64}$/.test(version) ||
		typeof build !== "number" ||
		!Number.isSafeInteger(build) ||
		build <= 0 ||
		!safeFile(sdk) ||
		!safeFile(checker)
	)
		throw new Error("latest.json has no usable release with an SDK and a checker")
	return { version, build, sdk, checker }
}

export async function newestRelease() {
	const bytes = await bucketFile("client", "latest.json")
	return parseRelease(JSON.parse(new TextDecoder().decode(bytes)))
}

export async function decryptFile(
	sealed: Uint8Array,
	keyHex: string,
	scriptId: string,
	revision: number,
	name: string
) {
	const key = Uint8Array.fromHex(keyHex)
	const aes = await crypto.subtle.importKey("raw", key, "AES-GCM", false, ["decrypt"])
	const plain = await crypto.subtle.decrypt(
		{
			name: "AES-GCM",
			iv: sealed.slice(0, 12),
			additionalData: new TextEncoder().encode(
				`volcren:${revisionFolder(scriptId, revision)}/${name}`
			)
		},
		aes,
		sealed.slice(12)
	)
	return new TextDecoder().decode(plain)
}

async function revisionSources(scriptId: string, revision: number, files: string[]) {
	const key = await revisionKey(scriptId, revision)
	const folder = revisionFolder(scriptId, revision)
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
	const problems: Problem[] = []
	let current: Problem | null = null
	for (const line of output.split("\n")) {
		const match = DIAGNOSTIC.exec(line)
		if (match) {
			const [, path, row, column, kind, message] = match
			const file = relative(runDir, resolve(runDir, path))
			current = null
			if (!COUNTED_KINDS.has(kind) || !files.includes(file)) continue
			current = { file, line: Number(row), column: Number(column), message }
			problems.push(current)
		} else if (current && line.trim()) {
			current.message += `\n${line}`
		}
	}
	const unique = new Map<string, Problem>()
	for (const problem of problems) {
		if (problem.message.length > MAX_MESSAGE_CHARS)
			problem.message = `${problem.message.slice(0, MAX_MESSAGE_CHARS)}…`
		unique.set(JSON.stringify(problem), problem)
	}
	return [...unique.values()]
}

const fileProblem = (file: string, message: string): Problem => ({
	file,
	line: 1,
	column: 1,
	message
})

export function headerProblems(sources: SourceFile[]): Problem[] {
	return sources
		.filter((source) => !STRICT_HEADER.test(source.text))
		.map((source) => fileProblem(source.name, "Every file starts with --!strict."))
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
	if (child.signalCode) return [fileProblem(names[0], "The check took too long and was stopped.")]
	const output = `${stdout}\n${stderr}`
	if (code !== 0 && !output.split("\n").some((line) => DIAGNOSTIC.test(line)))
		throw new Error(`${basename(command[0])} exited with ${code}: ${output.trim().slice(0, 2000)}`)
	return parseDiagnostics(output, runDir, names)
}

async function analyze(release: Release, sources: SourceFile[]): Promise<Problem[]> {
	if (!sources.length) return [fileProblem("", "The revision has no .luau file.")]
	const [analyzer, sdk, checker] = await Promise.all([
		analyzerDir(),
		sdkDir(release),
		checkerDir(release)
	])
	const runs = join(root(), "runs")
	await mkdir(runs, { recursive: true })
	const runDir = await mkdtemp(join(runs, "check-"))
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
			runTool([join(checker, "injector"), "check", ...names], runDir, names),
			runTool([join(analyzer, "luau-analyze"), "--mode=strict", ...names], runDir, names)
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
