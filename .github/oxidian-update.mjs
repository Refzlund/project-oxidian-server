// Applies an Oxidian server release (a git ref, usually FETCH_HEAD) to this repository.
// Replaces the server's own files; merges wrangler.jsonc so this copy's names stay as they were chosen at deploy.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const ref = process.argv[2] ?? 'FETCH_HEAD';
const show = (file) => execFileSync('git', ['show', `${ref}:${file}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

for (const file of ['worker.js', 'package.json', 'README.md', '.github/oxidian-update.mjs']) {
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, show(file));
}

/** JSON with comments and trailing commas, as Cloudflare may have rewritten it. */
function parseJsonc(text) {
	let out = '';
	for (let i = 0, str = false; i < text.length; i++) {
		const c = text[i];
		if (str) {
			out += c;
			if (c === '\\') out += text[++i] ?? '';
			else if (c === '"') str = false;
		} else if (c === '"') {
			str = true;
			out += c;
		} else if (c === '/' && text[i + 1] === '/') {
			while (i < text.length && text[i] !== '\n') i++;
			out += '\n';
		} else if (c === '/' && text[i + 1] === '*') {
			i = text.indexOf('*/', i + 2) + 1 || text.length;
		} else out += c;
	}
	return JSON.parse(out.replace(/,(\s*[}\]])/g, '$1'));
}

const upstream = parseJsonc(show('wrangler.jsonc'));
const mine = existsSync('wrangler.jsonc') ? parseJsonc(readFileSync('wrangler.jsonc', 'utf8')) : {};
const merged = { ...mine, ...upstream };
// Names and ids chosen at deploy (and anything Cloudflare added) stay this copy's own.
for (const key of ['name', 'account_id', 'routes', 'route', 'workers_dev', 'vars']) if (key in mine) merged[key] = mine[key];
merged.r2_buckets = (upstream.r2_buckets ?? []).map((b) => {
	const own = (mine.r2_buckets ?? []).find((x) => x.binding === b.binding);
	return own ? { ...b, bucket_name: own.bucket_name } : b;
});
// Tells the server which repository it deploys from, so Oxidian's "Check for updates" can run this workflow.
if (/^[\w.-]+\/[\w.-]+$/.test(process.env.GITHUB_REPOSITORY ?? '')) merged.vars = { ...(merged.vars ?? {}), OXIDIAN_REPO: process.env.GITHUB_REPOSITORY };
writeFileSync('wrangler.jsonc', JSON.stringify(merged, null, '\t') + '\n');
console.log('Updated to Oxidian server', JSON.parse(readFileSync('package.json', 'utf8')).version);
