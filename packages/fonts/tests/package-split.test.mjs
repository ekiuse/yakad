import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const catalog = JSON.parse(readFileSync(join(root, "catalog.json"), "utf8"));
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

test("core package excludes language fonts from its tarball", () => {
    assert.ok(!pkg.files.some((f) => f.includes("languages")), "files must not include assets/fonts/languages");
    assert.ok(pkg.files.includes("assets/fonts/quran"));
    assert.ok(pkg.exports["./css"]);
    assert.ok(pkg.exports["./catalog"]);
    assert.ok(pkg.exports["./next"]);
});

test("core CSS registers every core font", () => {
    const css = readFileSync(join(root, "dist/fonts.css"), "utf8");
    const core = catalog.fonts.filter((f) => f.category !== "language");
    assert.equal((css.match(/@font-face/g) ?? []).length, core.length + 3);
    for (const font of core) assert.ok(css.includes(`../${font.file}`), font.file);
});

test("every language family generates a publishable package", () => {
    execFileSync("node", [join(root, "scripts/generate-packages.mjs")], { stdio: "pipe" });
    const manifest = JSON.parse(readFileSync(join(root, "generated/manifest.json"), "utf8"));
    const languages = catalog.fonts.filter((f) => f.category === "language");
    assert.equal(manifest.length, languages.length);
    for (const entry of manifest) {
        const dir = join(root, entry.dir);
        const familyPkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
        assert.equal(familyPkg.name, entry.name);
        assert.ok(existsSync(join(dir, "index.css")), entry.name);
        assert.ok(existsSync(join(dir, "metadata.json")), entry.name);
        assert.ok(familyPkg.files.some((f) => /license|ofl/i.test(f)), `${entry.name} ships its license`);
    }
});

test("core tarball stays well under npm limits", () => {
    execFileSync("npm", ["run", "build"], { cwd: root, stdio: "pipe" });
    const out = execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], {
        cwd: root,
        encoding: "utf8",
    });
    const [info] = JSON.parse(out.slice(out.indexOf("[")));
    assert.ok(info.size < 10 * 1048576, `core tarball ${(info.size / 1048576).toFixed(2)} MB`);
    assert.ok(!info.files.some((f) => f.path.includes("languages/")), "no language fonts in core tarball");
});
