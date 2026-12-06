"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/:user_id", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "UserNoteResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { user_id } = req.params;
    const note = await database_1.Note.findOne({
        where: {
            owner: { id: req.user_id },
            target: { id: user_id },
        },
    });
    return res.json({
        note: note?.content ?? "",
        note_user_id: user_id,
        user_id: req.user_id,
    });
});
router.put("/:user_id", (0, middlewares_1.route)({
    requestBody: "UserNoteUpdateSchema",
    responses: {
        204: {},
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { user_id } = req.params;
    const owner = req.user;
    const target = await database_1.User.findOneOrFail({ where: { id: user_id } }); //if noted user does not exist throw
    const { note } = req.body;
    if (note && note.length) {
        // upsert a note
        if (await database_1.Note.findOne({
            where: {
                owner: { id: owner.id },
                target: { id: target.id },
            },
        })) {
            await database_1.Note.update({ owner: { id: owner.id }, target: { id: target.id } }, { owner, target, content: note });
        }
        else {
            await database_1.Note.insert({
                id: util_1.Snowflake.generate(),
                owner,
                target,
                content: note,
            });
        }
    }
    else {
        await database_1.Note.delete({
            owner: { id: owner.id },
            target: { id: target.id },
        });
    }
    await (0, util_1.emitEvent)({
        event: "USER_NOTE_UPDATE",
        data: {
            note: note,
            id: target.id,
        },
        user_id: owner.id,
    });
    return res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=notes.js.map