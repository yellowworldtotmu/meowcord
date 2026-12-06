"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const express_1 = require("express");
const file_type_1 = require("file-type");
const api_1 = require("@spacebar/api");
const cdn_1 = require("@spacebar/cdn");
const database_1 = require("@spacebar/database");
const ANIMATED_MIME_TYPES = ["image/apng", "image/gif", "image/gifv"];
const STATIC_MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/avif", "image/svg+xml", "image/svg"];
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, api_1.route)({
    right: "OPERATOR",
    responses: {
        200: {},
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    // if (req.headers.signature !== Config.get().security.requestSignature) throw new HTTPError("Invalid request signature");
    const { user_id } = req.params;
    if (!/^\d{1,20}$/.test(user_id))
        return res.status(404).send("No such user");
    if (!(cdn_1.storage instanceof cdn_1.FileStorage))
        return res.status(500).send("S3 storage isn't currently supported by this endpoint");
    if (!(await cdn_1.storage.exists(`avatars/${user_id}`)))
        return res.status(404).send("No such user");
    res.writeHead(200);
    const dirs = await promises_1.default.readdir(cdn_1.storage.getFsPath(`avatars/${user_id}`));
    for (const dirEnt of dirs) {
        console.log(dirEnt);
        res.write(`Found dirEnt: ${dirEnt}...`);
        const buffer = await promises_1.default.readFile(cdn_1.storage.getFsPath(`avatars/${user_id}/${dirEnt}`));
        let hash = node_crypto_1.default.createHash("md5").update(buffer).digest("hex");
        const type = await (0, file_type_1.fileTypeFromBuffer)(buffer);
        if (ANIMATED_MIME_TYPES.includes(type?.mime ?? ""))
            hash = `a_${hash}`; // animated icons have a_ infront of the hash
        res.write(` Read file, correct hash: ${hash}, type: ${type?.mime}...`);
        if (dirEnt != hash) {
            // update any references
            const messages = await database_1.Message.find({ where: { author_id: user_id, avatar: dirEnt } });
            if (messages.length > 0) {
                res.write(" Updating message refs");
                for (const message of messages) {
                    message.avatar = hash;
                    await message.save();
                    res.write(".");
                }
            }
            const user = await database_1.User.findOne({ where: { id: user_id, avatar: dirEnt } });
            if (user) {
                res.write(" Updating user ref...");
                user.avatar = hash;
                await user.save();
            }
            const webhook = await database_1.Webhook.findOne({ where: { id: user_id, avatar: dirEnt } });
            if (webhook) {
                res.write(" Updating webhook ref...");
                webhook.avatar = hash;
                await webhook.save();
            }
            res.write(" Moving file...");
            await cdn_1.storage.move(`avatars/${user_id}/${dirEnt}`, `avatars/${user_id}/${hash}`);
        }
        res.write("\n");
    }
    return res.end();
});
exports.default = router;
//# sourceMappingURL=rehash.js.map