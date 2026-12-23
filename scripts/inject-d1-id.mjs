#!/usr/bin/env node
/**
 * LOCAL PATCH — CI helper (vidakpop/mail-flare fork).
 * Writes the D1 database_id from the D1_DATABASE_ID environment variable into
 * the local wrangler.jsonc, without committing the account-specific value.
 * The local dev copy usually already has it; CI checkouts do not.
 */
import { readFile, writeFile } from "node:fs/promises";

const id = process.env.D1_DATABASE_ID;
if (!id) {
	console.error("D1_DATABASE_ID is not set");
	process.exit(1);
}

const file = new URL("../wrangler.jsonc", import.meta.url);
let text = await readFile(file, "utf8");

if (text.includes('"database_id"')) {
	text = text.replace(/"database_id"\s*:\s*"[^"]*"/, `"database_id": "${id}"`);
} else {
	const anchor = '"database_name": "mailflare"';
	if (!text.includes(anchor)) {
		console.error('Could not find "database_name": "mailflare" in wrangler.jsonc');
		process.exit(1);
	}
	text = text.replace(anchor, `${anchor},\n\t\t\t\t"database_id": "${id}"`);
}

await writeFile(file, text, "utf8");
console.log("wrangler.jsonc now points at D1 database", id);
