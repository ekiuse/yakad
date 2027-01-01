#!/usr/bin/env node
/**
 * Publish @yakad/fonts (core) and the generated @yakad/font-<slug>
 * family packages, in that order.
 *
 * Usage:
 *   node scripts/publish.mjs              # dry-run: pack sizes only
 *   node scripts/publish.mjs --publish    # actually publish to npm
 *   node scripts/publish.mjs --only noto-sans-sc
 *   node scripts/publish.mjs --core-only
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const publish = args.includes("--publish");
const coreOnly = args.includes("--core-only");
const onlyIndex = args.indexOf("--only");
const only = onlyIndex >= 0 ? args[onlyIndex + 1] : null;

execFileSync("node", [join(root, "scripts/generate-packages.mjs")], { stdio: "inherit" });
execFileSync("npm", ["run", "build"], { cwd: root, stdio: "inherit" });

const manifest = JSON.parse(readFileSync(join(root, "generated/manifest.json"), "utf8"));
const targets = [
    { name: "@yakad/fonts", dir: root },
    ...(coreOnly ? [] : manifest.filter((m) => !only || m.slug === only).map((m) => ({ name: m.name, dir: join(root, m.dir) }))),
];
if (only && targets.length === 1) throw new Error(`No family package with slug "${only}"`);

let total = 0;
for (const target of targets) {
    const out = execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], {
        cwd: target.dir,
        encoding: "utf8",
    });
    const [info] = JSON.parse(out.slice(out.indexOf("[")));
    total += info.size;
    console.log(`${target.name}: tarball ${(info.size / 1048576).toFixed(2)} MB, unpacked ${(info.unpackedSize / 1048576).toFixed(2)} MB, ${info.entryCount} files`);
    if (info.size > 50 * 1048576) throw new Error(`${target.name} tarball exceeds the 50 MB safety budget`);
}
console.log(`total: ${targets.length} packages, ${(total / 1048576).toFixed(2)} MB of tarballs`);

if (!publish) {
    console.log("\nDry-run only. Re-run with --publish to publish core first, then family packages.");
    process.exit(0);
}
for (const target of targets) {
    console.log(`\npublishing ${target.name}...`);
    execFileSync("npm", ["publish", "--access", "public", "--ignore-scripts"], { cwd: target.dir, stdio: "inherit" });
}
