"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
process.on("uncaughtException", console.error);
process.on("unhandledRejection", console.error);
process.env.DB_LOGGING = "true";
const database_1 = require("@spacebar/database");
async function main() {
    let success = false;
    while (!success) {
        try {
            await (0, database_1.initDatabase)().then(async () => {
                await (0, database_1.closeDatabase)().then(async () => {
                    console.log("Successfully applied migrations!");
                    success = true;
                });
            });
        }
        catch (e) {
            console.error("Failed to apply migrations, retrying in 2s...", e);
            await new Promise((res) => void setTimeout(res, 2000));
            await main();
        }
    }
}
main().then(() => console.log("meow"));
//# sourceMappingURL=apply-migrations.js.map