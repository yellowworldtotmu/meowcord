import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const GO_VERSION = "1.25.5";
const GO_SHA256 = "9e9b755d63b36acf30c12a9a3fc379243714c1c6d3dd72861da637f336ebb35b";
const root = process.cwd();
const source = join(root, "extra", "pion-sfu");
const output = join(source, "pion-sfu");
const log = (message) => console.log(`[SFU] ${message}`);

if (!existsSync(join(source, "go.mod"))) {
    log("source not present; skipped");
    process.exit(0);
}
if (process.env.SKIP_SFU_BUILD === "1") {
    log("SKIP_SFU_BUILD=1; skipped");
    process.exit(0);
}
const renderBuild = process.env.RENDER === "true" || !!process.env.RENDER_EXTERNAL_HOSTNAME || process.env.BUILD_SFU === "1";
if (!renderBuild) {
    log("not a Render build; skipped (set BUILD_SFU=1 to build locally)");
    process.exit(0);
}

const go = "/tmp/go/bin/go";
if (!existsSync(go)) {
    const archive = `/tmp/go${GO_VERSION}.linux-amd64.tar.gz`;
    if (!existsSync(archive)) {
        log(`downloading Go ${GO_VERSION}`);
        const response = await fetch(`https://go.dev/dl/go${GO_VERSION}.linux-amd64.tar.gz`);
        if (!response.ok) throw new Error(`Go download failed with HTTP ${response.status}`);
        const data = Buffer.from(await response.arrayBuffer());
        const actual = createHash("sha256").update(data).digest("hex");
        if (actual !== GO_SHA256) throw new Error(`Go checksum mismatch: ${actual}`);
        writeFileSync(archive, data);
    }
    const actual = createHash("sha256").update(readFileSync(archive)).digest("hex");
    if (actual !== GO_SHA256) throw new Error(`Go archive checksum mismatch: ${actual}`);
    log("extracting Go");
    execFileSync("tar", ["-C", "/tmp", "-xzf", archive], { stdio: "inherit" });
    execFileSync("chmod", ["+x", go]);
}

log("building pion-sfu");
execFileSync(go, ["build", "-trimpath", "-ldflags", "-s -w", "-o", output, "."], {
    cwd: source,
    stdio: "inherit",
    env: {
        ...process.env,
        GOTOOLCHAIN: "local",
        GOCACHE: "/tmp/go-cache",
        GOMODCACHE: "/tmp/go-mod",
    },
});
log(`built ${output} (${Math.round(statSync(output).size / 1024 / 1024)} MB)`);
