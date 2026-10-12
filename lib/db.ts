import { readFile } from "fs/promises";
import path from "path";
import { Pool, PoolClient } from "pg";

let pool: Pool | null = null;
let schemaReady = false;

function getPool(): Pool {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured.");
  }

  if (!pool) {
    const dbUrl = new URL(process.env.DATABASE_URL);
    dbUrl.searchParams.delete("sslmode");
    
    pool = new Pool({
      connectionString: dbUrl.toString(),
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
      ssl: {
        rejectUnauthorized: false,
      },
    });
  }

  return pool;
}

export async function ensureDbReady() {
  const activePool = getPool();
  const client = await activePool.connect();

  try {
    if (!schemaReady) {
      const schemaPath = path.join(process.cwd(), "database", "schema.sql");
      const schemaSql = await readFile(schemaPath, "utf8");
      await client.query(schemaSql);
      schemaReady = true;
    }
  } finally {
    client.release();
  }
}

export async function initDb() {
  await ensureDbReady();
  return true;
}

export function isDbAvailable(): boolean {
  try {
    getPool();
    return true;
  } catch {
    return false;
  }
}

export async function query(text: string, params?: any[]) {
  await ensureDbReady();
  return getPool().query(text, params);
}

export async function getClient(): Promise<PoolClient> {
  await ensureDbReady();
  return getPool().connect();
}

export async function transaction<T>(
  callback: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getClient();

  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
