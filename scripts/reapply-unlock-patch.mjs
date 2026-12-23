#!/usr/bin/env node
/**
 * LOCAL PATCH — community unlock re-applier (vidakpop/mail-flare fork).
 *
 * Checks that the MAILFLARE_UNLOCKED override is present in
 * src/lib/licenses/service.ts. If it is missing (for example after merging an
 * upstream change that touched the file), it re-applies the patch.
 *
 * Exit codes:
 *   0  patch present, or successfully re-applied
 *   1  patch missing and the anchor could not be found — manual work needed
 *
 * Run from the repository root: node scripts/reapply-unlock-patch.mjs
 */
import { readFile, writeFile } from "node:fs/promises";

const FILE = new URL("../src/lib/licenses/service.ts", import.meta.url);
const MARKER = "LOCAL PATCH — community unlock";

const ORIGINAL = `export async function getLicenseStatus(env: CloudflareEnv): Promise<LicenseStatus> {
	return toLicenseStatus(await getOrCreateLicenseSettings(env));
}`;

const PATCHED = `export async function getLicenseStatus(env: CloudflareEnv): Promise<LicenseStatus> {
	const settings = await getOrCreateLicenseSettings(env);
	// LOCAL PATCH — community unlock (vidakpop/mail-flare fork).
	// When the MAILFLARE_UNLOCKED Worker secret is set to "1", this self-hosted
	// install reports an active business plan: account management, shared
	// mailboxes, account forwarding and branding are unlocked locally, as the
	// AGPL-3.0 license permits for a modified self-hosted copy. Remove the
	// secret (or set any other value) to restore stock community behaviour.
	// Re-applied automatically by scripts/reapply-unlock-patch.mjs.
	if ((env as unknown as { MAILFLARE_UNLOCKED?: string }).MAILFLARE_UNLOCKED === "1") {
		return {
			plan: "business",
			state: "active",
			features: [],
			seatLimit: null,
			instanceId: settings.instanceId,
			instanceUrl: settings.instanceUrl,
			active: true,
			activatedAt: settings.activatedAt,
			validatedAt: settings.validatedAt,
		};
	}
	return toLicenseStatus(settings);
}`;

const source = await readFile(FILE, "utf8");

if (source.includes(MARKER)) {
	console.log("unlock patch: already present, nothing to do");
	process.exit(0);
}

if (!source.includes(ORIGINAL)) {
	console.error(
		"unlock patch: marker not found and the original getLicenseStatus body no longer matches upstream.\n" +
			"The upstream code changed — re-apply the MAILFLARE_UNLOCKED override by hand in\n" +
			"src/lib/licenses/service.ts (see git history of this fork for the previous patch)."
	);
	process.exit(1);
}

await writeFile(FILE, source.replace(ORIGINAL, PATCHED), "utf8");
console.log("unlock patch: re-applied to src/lib/licenses/service.ts");
