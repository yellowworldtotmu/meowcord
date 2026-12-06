"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const typeorm_1 = require("typeorm");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "EmojiSourceResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { emoji_id } = req.params;
    const emoji = await database_1.Emoji.findOne({ where: { id: emoji_id } });
    if (!emoji) {
        res.status(404).json({
            code: util_1.DiscordApiErrors.UNKNOWN_EMOJI.code,
            message: `No emoji with ID ${emoji_id} appear to exist. Are you sure you didn't mistype it?`,
            errors: {},
        });
        return;
    }
    if (emoji.guild_id)
        res.json({
            type: "GUILD",
            guild: {
                ...(await database_1.Guild.findOne({
                    where: {
                        id: emoji.guild_id,
                    },
                    select: {
                        id: true,
                        name: true,
                        icon: true,
                        description: true,
                        features: true,
                        emojis: true,
                        premium_tier: true,
                        premium_subscription_count: true,
                    },
                })),
                approximate_member_count: await database_1.Member.countBy({
                    guild_id: emoji.guild_id,
                }),
                approximate_presence_count: await database_1.Member.countBy({
                    guild_id: emoji.guild_id,
                    user: {
                        sessions: {
                            status: (0, typeorm_1.In)(["online", "away", "dnd"]),
                        },
                    },
                }),
            },
        });
    else if (emoji.application_id) {
        const app = await database_1.Application.findOneOrFail({
            where: { id: emoji.application_id },
            select: { id: true, name: true },
        });
        res.json({
            type: "APPLICATION",
            application: {
                id: app.id,
                name: app.name,
            },
        });
    }
    else
        throw new Error("Assertion failure: emoji is neither owned by a guild nor application...?");
});
exports.default = router;
//# sourceMappingURL=source.js.map