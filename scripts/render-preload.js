// Runs before the server starts (see bunfig.toml). Render starts the committed
// dist/ output, so this keeps the two deployment fixes in place without a rebuild.
const fs = require("node:fs");

// 1) Neon's pgbouncer pooler reuses backends across clients: a session-level
//    advisory lock left behind by a killed process blocks later boots (the CDN
//    never mounts). Use Neon's direct endpoint instead.
try {
    const db = process.env.DATABASE;
    if (db && db.includes("-pooler")) process.env.DATABASE = db.replace("-pooler", "");
} catch (error) {
    console.error("[preload] database", error.message);
}

// 2) Guild icons/banners/splashes arrive as base64 data URIs, so a full-size
//    client upload exceeds the API's 10 MB JSON limit. Raise it to 20 MB.
try {
    const file = "dist/api/Server.js";
    const source = fs.readFileSync(file, "utf8");
    if (source.includes('limit: "10mb"')) fs.writeFileSync(file, source.replace('limit: "10mb"', 'limit: "20mb"'));
} catch (error) {
    console.error("[preload] body limit", error.message);
}

// 3) The start command writes a fresh config.json on every boot. Disable the
//    sign-up captcha for this instance when DISABLE_SIGNUP_CAPTCHA=true, so
//    accounts can be provisioned through the API. Unset the variable and
//    restart to require the captcha again.
try {
    const path = process.env.CONFIG_PATH;
    if (process.env.DISABLE_SIGNUP_CAPTCHA === "true" && path && fs.existsSync(path)) {
        const config = JSON.parse(fs.readFileSync(path, "utf8"));
        config.register = { ...(config.register ?? {}), requireCaptcha: false };
        fs.writeFileSync(path, JSON.stringify(config, null, 2));
    }
} catch (error) {
    console.error("[preload] signup captcha", error.message);
}
