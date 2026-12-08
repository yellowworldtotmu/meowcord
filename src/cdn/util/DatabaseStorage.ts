import { Readable } from "node:stream";
import { HTTPError } from "lambert-server/HTTPError";
import { isSqlite } from "@spacebar/database/Sql";
import type { Storage, StorageRead } from "./Storage";
import { storageQuery } from "./storageQueryRunner";

export interface TierStorage extends Storage {
    inventory(): AsyncIterable<{ path: string; size: number }>;
}

const positiveBytes = (value: string | undefined, fallback: number) => {
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const MAX_OBJECT_BYTES = positiveBytes(process.env.STORAGE_DATABASE_MAX_OBJECT_BYTES, 16 * 1024 * 1024);
const MAX_TOTAL_BYTES = positiveBytes(process.env.STORAGE_DATABASE_MAX_BYTES, 128 * 1024 * 1024);

const bind = (index: number) => (isSqlite() ? "?" : `$${index}`);

const asBuffer = (value: Buffer | Uint8Array | string) => (Buffer.isBuffer(value) ? value : Buffer.from(value));

export class DatabaseStorage implements TierStorage {
    constructor(
        private readonly spillover: TierStorage,
        private readonly maxObjectBytes = MAX_OBJECT_BYTES,
        private readonly maxTotalBytes = MAX_TOTAL_BYTES,
    ) {}

    private async storedSize(path: string): Promise<number | null> {
        const rows: { size: string | number }[] = await storageQuery(`SELECT size FROM storage_objects WHERE path=${bind(1)}`, [path]);
        return rows[0] ? Number(rows[0].size) : null;
    }

    private async storedBytes(): Promise<number> {
        const rows: { total: string | number }[] = await storageQuery("SELECT COALESCE(SUM(size), 0) AS total FROM storage_objects");
        return Number(rows[0]?.total ?? 0);
    }

    private async readRow(path: string): Promise<{ size: number; data: Buffer } | null> {
        const rows: { size: string | number; data: Buffer | Uint8Array }[] = await storageQuery(`SELECT size,data FROM storage_objects WHERE path=${bind(1)}`, [path]);
        const row = rows[0];
        return row ? { size: Number(row.size), data: asBuffer(row.data) } : null;
    }

    private async removeStored(path: string) {
        await storageQuery(`DELETE FROM storage_objects WHERE path=${bind(1)}`, [path]);
    }

    private async fitsInDatabase(path: string, bytes: number) {
        const existing = await this.storedSize(path);
        const total = await this.storedBytes();
        return bytes <= this.maxObjectBytes && total - (existing ?? 0) + bytes <= this.maxTotalBytes;
    }

    async set(path: string, data: Buffer) {
        if (!(await this.fitsInDatabase(path, data.length))) {
            await this.removeStored(path);
            return this.spillover.set(path, data);
        }
        const sql = isSqlite()
            ? `INSERT INTO storage_objects(path,size,data,created_at) VALUES(?,?,?,?)
               ON CONFLICT(path) DO UPDATE SET size=excluded.size,data=excluded.data,created_at=excluded.created_at`
            : `INSERT INTO storage_objects(path,size,data,created_at) VALUES($1,$2,$3,$4)
               ON CONFLICT(path) DO UPDATE SET size=excluded.size,data=excluded.data,created_at=excluded.created_at`;
        await storageQuery(sql, [path, data.length, data, Date.now()]);
        if (await this.spillover.isFile(path)) await this.spillover.delete(path);
    }

    async get(path: string) {
        const row = await this.readRow(path);
        if (row) return row.data;
        return this.spillover.get(path);
    }

    async openRead(path: string, signal?: AbortSignal): Promise<StorageRead | null> {
        const row = await this.readRow(path);
        if (row) return { size: row.size, stream: Readable.from([row.data]) };
        return this.spillover.openRead?.(path, signal) ?? null;
    }

    async exists(path: string) {
        if ((await this.storedSize(path)) !== null) return true;
        return this.spillover.exists(path);
    }

    async isFile(path: string) {
        if ((await this.storedSize(path)) !== null) return true;
        return this.spillover.isFile(path);
    }

    async delete(path: string) {
        await this.removeStored(path);
        await this.spillover.delete(path);
    }

    async move(path: string, destination: string) {
        if (path === destination) return;
        if ((await this.storedSize(path)) !== null) {
            await this.delete(destination);
            await storageQuery(`UPDATE storage_objects SET path=${bind(1)} WHERE path=${bind(2)}`, [destination, path]);
            await this.spillover.delete(path);
            return;
        }
        return this.spillover.move(path, destination);
    }

    async clone(path: string, destination: string) {
        if ((await this.storedSize(path)) !== null) {
            const data = await this.get(path);
            if (!data) throw new HTTPError("Storage source not found", 404);
            await this.set(destination, data);
            return;
        }
        return this.spillover.clone(path, destination);
    }

    async *inventory() {
        const rows: { path: string; size: string | number }[] = await storageQuery("SELECT path,size FROM storage_objects");
        const stored = new Set<string>();
        for (const row of rows) {
            stored.add(row.path);
            yield { path: row.path, size: Number(row.size) };
        }
        for await (const object of this.spillover.inventory()) {
            if (!stored.has(object.path)) yield object;
        }
    }
}
