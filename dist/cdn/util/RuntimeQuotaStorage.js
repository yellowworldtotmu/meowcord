"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuotaStorage = void 0;
const Sql_1 = require("@spacebar/database/Sql");
// Copyright Spacebar & contributors 2026 (AGPLv3)
const node_crypto_1 = require("node:crypto");
const node_stream_1 = require("node:stream");
const HTTPError_1 = require("lambert-server/HTTPError");
const Database_1 = require("../../database/Database");
const Config_1 = require("../../util/util/Config");
const storageOwnership_1 = require("./storageOwnership");
const storageInventoryReferences_1 = require("./storageInventoryReferences");
const touchIntervalMs = 60 * 60 * 1000;
const touchFlushDelayMs = 30 * 1000;
const touchMemory = 100000;
class QuotaStorage {
    backend;
    initialized;
    namespace;
    touched = new Map();
    pendingTouches = new Set();
    touchTimer;
    reading = new Map();
    constructor(backend, identity) {
        this.backend = backend;
        this.namespace = (0, node_crypto_1.createHash)("sha256").update(identity).digest("hex");
    }
    validate(path) {
        if (!path || path.length > 2048 || /[\\\0]/.test(path) || !path.split("/").every((part) => part && part !== "." && part !== ".."))
            throw new HTTPError_1.HTTPError("Invalid storage path", 400);
    }
    async exclusive(callback) {
        const database = (0, Database_1.getDatabase)();
        if (!database)
            throw new HTTPError_1.HTTPError("Storage database unavailable", 503);
        const runner = database.createQueryRunner();
        await runner.connect();
        try {
            if (!(0, Sql_1.isSqlite)())
                await runner.query("SELECT pg_advisory_lock(hashtextextended($1,17014))", [this.namespace]);
            else
                await runner.startTransaction();
            try {
                return await callback(runner);
            }
            finally {
                if ((0, Sql_1.isSqlite)())
                    await runner.commitTransaction();
            }
        }
        finally {
            if (!(0, Sql_1.isSqlite)())
                await runner.query("SELECT pg_advisory_unlock(hashtextextended($1,17014))", [this.namespace]).catch(() => { });
            await runner.release();
        }
    }
    initialize() {
        this.initialized ??= this.exclusive(async (runner) => {
            await runner.startTransaction();
            try {
                await runner.query((0, Sql_1.isSqlite)()
                    ? "CREATE TEMP TABLE IF NOT EXISTS storage_runtime_inventory(path varchar(2048) PRIMARY KEY)"
                    : "CREATE TEMP TABLE storage_runtime_inventory(path varchar(2048) PRIMARY KEY) ON COMMIT DROP");
                if ((0, Sql_1.isSqlite)())
                    await runner.query("DELETE FROM storage_runtime_inventory");
                const references = new storageInventoryReferences_1.StorageInventoryReferences({ query: (sql, parameters) => runner.query(sql, parameters) });
                let count = 0;
                for await (const object of this.backend.inventory()) {
                    this.validate(object.path);
                    if (!Number.isSafeInteger(object.size) || object.size < 0 || ++count > 10000000)
                        throw new HTTPError_1.HTTPError("Storage inventory exceeds safety bounds", 503);
                    const [known] = await runner.query("SELECT * FROM storage_runtime_objects WHERE namespace=$1 AND path=$2", [this.namespace, object.path]);
                    const uncertain = this.backend.remoteGenerationConfirmation && known?.pending && object.generation !== known.operation_generation;
                    const owner = known ?? (await references.resolve(object.path));
                    const budget = known?.budget_principal ?? (await this.budgetPrincipal(runner, owner.principal));
                    await runner.query(`INSERT INTO storage_runtime_objects(namespace,path,principal,category,bytes,budget_principal,last_used_at) VALUES($1,$2,$3,$4,$5,$6,$9)
                        ON CONFLICT(namespace,path) DO UPDATE SET bytes=$5,reserved_bytes=$7,pending=$8`, [
                        this.namespace,
                        object.path,
                        owner.principal,
                        owner.category,
                        uncertain ? Math.max(Number(known.bytes), object.size) : object.size,
                        budget,
                        uncertain ? known.reserved_bytes : 0,
                        !!uncertain,
                        Date.now(),
                    ]);
                    await runner.query("INSERT INTO storage_runtime_inventory(path) VALUES($1)", [object.path]);
                }
                await runner.query(`DELETE FROM storage_runtime_objects WHERE namespace=$1 AND path NOT IN (SELECT path FROM storage_runtime_inventory) ${this.backend.remoteGenerationConfirmation ? "AND NOT pending" : ""}`, [this.namespace]);
                await runner.commitTransaction();
            }
            catch (error) {
                await runner.rollbackTransaction();
                throw error;
            }
        });
        return this.initialized;
    }
    async owner(runner, path, source) {
        if (source)
            return { principal: source.principal, category: source.category };
        const actor = storageOwnership_1.storageOwnership.getStore();
        const references = new storageInventoryReferences_1.StorageInventoryReferences({ query: (sql, parameters) => runner.query(sql, parameters) });
        const resolved = await references.resolve(path);
        if (resolved.category === "cache")
            return resolved;
        if (actor) {
            if (actor !== "system:cache" && !(await references.persistedPrincipal(actor)))
                throw new HTTPError_1.HTTPError("Invalid storage owner", 403);
            return { principal: actor, category: actor === "system:cache" ? "cache" : path.startsWith("harvests/") ? "export" : "upload" };
        }
        const owner = resolved;
        if (owner.category === "legacy-unattributed")
            return { principal: "system:managed", category: "managed" };
        return owner;
    }
    async budgetPrincipal(runner, principal) {
        const [type, id] = principal.split(":");
        if (type === "user") {
            const [bot] = await runner.query("SELECT a.owner_id AS owner_id FROM users u JOIN applications a ON a.bot_user_id=u.id WHERE u.id=$1 AND u.bot=$2", [id, true]);
            return bot?.owner_id ? `user:${bot.owner_id}` : principal;
        }
        if (type !== "webhook" && type !== "application")
            return principal;
        const table = type === "webhook" ? "webhooks" : "applications";
        const column = type === "webhook" ? "user_id" : "owner_id";
        const [owner] = await runner.query(`SELECT ${column} AS owner_id FROM ${table} WHERE id=$1`, [id]);
        return owner?.owner_id ? `user:${owner.owner_id}` : principal;
    }
    async object(runner, path) {
        const [row] = await runner.query("SELECT * FROM storage_runtime_objects WHERE namespace=$1 AND path=$2", [this.namespace, path]);
        if (row?.pending)
            throw new HTTPError_1.HTTPError("Storage operation requires restart reconciliation", 503);
        return row;
    }
    async reserve(runner, path, bytes, source) {
        this.validate(path);
        const prior = await this.object(runner, path);
        const owner = prior ?? (await this.owner(runner, path, source));
        if (prior && source && (prior.principal !== source.principal || prior.category !== source.category))
            throw new HTTPError_1.HTTPError("Storage ownership conflict", 409);
        const limits = Config_1.Config.get().cdn.storageQuota;
        if (owner.category === "cache")
            await this.evict(runner, path, bytes, !!prior, limits);
        const budget = prior?.budget_principal ?? source?.budget_principal ?? (await this.budgetPrincipal(runner, owner.principal));
        for (const prefix of ["instance", "principal", ...(owner.category === "cache" ? ["cache"] : [])]) {
            const byteLimit = limits[`${prefix}Bytes`], objectLimit = limits[`${prefix}Objects`];
            if (!Number.isSafeInteger(byteLimit) || byteLimit < 1 || !Number.isSafeInteger(objectLimit) || objectLimit < 1)
                throw new HTTPError_1.HTTPError("Invalid storage quota", 503);
            const usage = await this.usage(runner, prefix, prefix === "principal" ? budget : "");
            if (usage.bytes + BigInt(bytes) > BigInt(byteLimit) || usage.objects + (prior ? 0n : 1n) > BigInt(objectLimit))
                throw new HTTPError_1.HTTPError("Storage quota exceeded", 413);
        }
        const generation = (0, node_crypto_1.randomUUID)();
        await runner.query(`INSERT INTO storage_runtime_objects(namespace,path,principal,category,reserved_bytes,pending,budget_principal,operation_generation,last_used_at) VALUES($1,$2,$3,$4,$5,true,$6,$7,$8)
            ON CONFLICT(namespace,path) DO UPDATE SET reserved_bytes=$5,pending=true,operation_generation=$7,last_used_at=$8`, [this.namespace, path, owner.principal, owner.category, bytes, budget, generation, Date.now()]);
        return generation;
    }
    async usage(runner, scope, key) {
        const [row] = await runner.query("SELECT CAST(bytes AS text) AS bytes,CAST(objects AS text) AS objects FROM storage_runtime_usage WHERE namespace=$1 AND scope=$2 AND key=$3", [this.namespace, scope, key]);
        return { bytes: BigInt(row?.bytes ?? 0), objects: BigInt(row?.objects ?? 0) };
    }
    async evict(runner, path, bytes, replacing, limits) {
        const usage = await this.usage(runner, "cache", "");
        const excessBytes = usage.bytes + BigInt(bytes) - BigInt(limits.cacheBytes);
        const excessObjects = usage.objects + (replacing ? 0n : 1n) - BigInt(limits.cacheObjects);
        if ((excessBytes <= 0n && excessObjects <= 0n) || BigInt(bytes) > BigInt(limits.cacheBytes))
            return;
        await this.flushTouches(runner);
        const victims = [];
        let freedBytes = 0n;
        const enough = () => freedBytes >= excessBytes && BigInt(victims.length) >= excessObjects;
        for (let offset = 0; !enough(); offset += 500) {
            const rows = await runner.query(`SELECT path,bytes FROM storage_runtime_objects WHERE namespace=$1 AND category='cache' AND NOT pending AND reserved_bytes=0 AND path<>$2
                ORDER BY last_used_at,path LIMIT 500 OFFSET $3`, [this.namespace, path, offset]);
            for (const row of rows) {
                if (enough())
                    break;
                if (this.reading.has(row.path))
                    continue;
                victims.push({ path: row.path, bytes: BigInt(row.bytes) });
                freedBytes += BigInt(row.bytes);
            }
            if (rows.length < 500)
                break;
        }
        if (!enough())
            return;
        let evictedBytes = 0n;
        let evictedObjects = 0;
        for (const victim of victims) {
            if (this.reading.has(victim.path))
                continue;
            await runner.query("UPDATE storage_runtime_objects SET pending=true WHERE namespace=$1 AND path=$2", [this.namespace, victim.path]);
            try {
                await this.backend.delete(victim.path);
                await this.confirm(runner, victim.path);
            }
            catch (error) {
                await this.confirm(runner, victim.path).catch(() => { });
                console.warn(`[CDN] could not evict ${victim.path} from the upstream cache: ${error?.message ?? error}`);
                break;
            }
            this.touched.delete(victim.path);
            evictedBytes += victim.bytes;
            evictedObjects++;
        }
        if (!evictedObjects)
            return;
        await runner.query(`INSERT INTO storage_cache_evictions(namespace,objects,bytes,last_evicted_at) VALUES($1,$2,$3,$4)
            ON CONFLICT(namespace) DO UPDATE SET objects=storage_cache_evictions.objects+excluded.objects,bytes=storage_cache_evictions.bytes+excluded.bytes,
            last_evicted_at=excluded.last_evicted_at`, [this.namespace, evictedObjects, evictedBytes.toString(), Date.now()]);
    }
    touch(path) {
        const now = Date.now();
        if (now - (this.touched.get(path) ?? Number.NEGATIVE_INFINITY) < touchIntervalMs)
            return;
        this.touched.delete(path);
        this.touched.set(path, now);
        if (this.touched.size > touchMemory)
            this.touched.delete(this.touched.keys().next().value);
        this.pendingTouches.add(path);
        if (this.touchTimer)
            return;
        this.touchTimer = setTimeout(() => this.flushTouches().catch(() => { }), touchFlushDelayMs);
        this.touchTimer.unref?.();
    }
    async flushTouches(runner) {
        if (this.touchTimer)
            clearTimeout(this.touchTimer);
        this.touchTimer = undefined;
        if (!this.pendingTouches.size)
            return;
        const paths = [...this.pendingTouches];
        this.pendingTouches.clear();
        const now = Date.now();
        try {
            for (let start = 0; start < paths.length; start += 500) {
                const batch = paths.slice(start, start + 500);
                const sql = `UPDATE storage_runtime_objects SET last_used_at=$2 WHERE namespace=$1 AND category='cache' AND last_used_at<$2
                    AND path IN (${batch.map((_, index) => `$${index + 3}`).join(",")})`;
                const parameters = [this.namespace, now, ...batch];
                if (runner)
                    await runner.query(sql, parameters);
                else
                    await (0, Database_1.getDatabase)()?.query(sql, parameters);
            }
        }
        catch (error) {
            for (const path of paths)
                this.touched.delete(path);
            throw error;
        }
    }
    release(path) {
        const count = (this.reading.get(path) ?? 1) - 1;
        if (count > 0)
            this.reading.set(path, count);
        else
            this.reading.delete(path);
    }
    async confirm(runner, path, generation) {
        const read = await this.backend.openRead(path);
        if (this.backend.remoteGenerationConfirmation && generation && read?.generation !== generation) {
            read?.stream.destroy();
            throw new HTTPError_1.HTTPError("Storage generation requires reconciliation", 503);
        }
        if (!read) {
            await runner.query("DELETE FROM storage_runtime_objects WHERE namespace=$1 AND path=$2", [this.namespace, path]);
            return;
        }
        read.stream.destroy();
        await runner.query("UPDATE storage_runtime_objects SET bytes=$3,reserved_bytes=0,pending=false WHERE namespace=$1 AND path=$2", [this.namespace, path, read.size]);
    }
    async set(path, data, principal) {
        if (principal)
            return storageOwnership_1.storageOwnership.run(principal, () => this.set(path, data));
        await this.initialize();
        await this.exclusive(async (runner) => {
            const generation = await this.reserve(runner, path, data.length);
            try {
                await this.backend.set(path, data, undefined, generation);
                await this.confirm(runner, path, generation);
            }
            catch (error) {
                await this.confirm(runner, path).catch(() => { });
                throw error;
            }
        });
    }
    async clone(path, destination) {
        this.validate(path);
        await this.initialize();
        await this.exclusive(async (runner) => {
            const source = await this.object(runner, path);
            if (!source)
                throw new HTTPError_1.HTTPError("Storage source not found", 404);
            const generation = await this.reserve(runner, destination, Number(source.bytes), source);
            try {
                await this.backend.clone(path, destination, generation);
                await this.confirm(runner, destination, generation);
            }
            catch (error) {
                await this.confirm(runner, destination).catch(() => { });
                throw error;
            }
        });
    }
    async move(path, destination) {
        if (path === destination)
            return;
        this.validate(path);
        await this.initialize();
        await this.exclusive(async (runner) => {
            const source = await this.object(runner, path);
            if (!source)
                throw new HTTPError_1.HTTPError("Storage source not found", 404);
            const generation = await this.reserve(runner, destination, Number(source.bytes), source);
            try {
                await this.backend.clone(path, destination, generation);
                await this.confirm(runner, destination, generation);
                await runner.query("UPDATE storage_runtime_objects SET pending=true WHERE namespace=$1 AND path=$2", [this.namespace, path]);
                await this.backend.delete(path);
                await this.confirm(runner, path);
            }
            catch (error) {
                await this.confirm(runner, destination).catch(() => { });
                await this.confirm(runner, path).catch(() => { });
                throw error;
            }
        });
    }
    async delete(path) {
        this.validate(path);
        await this.initialize();
        await this.exclusive(async (runner) => {
            await this.object(runner, path);
            await runner.query("UPDATE storage_runtime_objects SET pending=true WHERE namespace=$1 AND path=$2", [this.namespace, path]);
            try {
                await this.backend.delete(path);
                await this.confirm(runner, path);
            }
            catch (error) {
                await this.confirm(runner, path).catch(() => { });
                throw error;
            }
        });
    }
    async openRead(path, signal) {
        this.reading.set(path, (this.reading.get(path) ?? 0) + 1);
        let read;
        try {
            read = await this.backend.openRead(path, signal);
        }
        catch (error) {
            this.release(path);
            throw error;
        }
        if (!read) {
            this.release(path);
            return null;
        }
        (0, node_stream_1.finished)(read.stream, () => this.release(path));
        this.touch(path);
        return read;
    }
    async get(path) {
        this.reading.set(path, (this.reading.get(path) ?? 0) + 1);
        try {
            const data = await this.backend.get(path);
            if (data)
                this.touch(path);
            return data;
        }
        finally {
            this.release(path);
        }
    }
    exists(path) {
        return this.backend.exists(path);
    }
    isFile(path) {
        return this.backend.isFile(path);
    }
}
exports.QuotaStorage = QuotaStorage;
//# sourceMappingURL=RuntimeQuotaStorage.js.map