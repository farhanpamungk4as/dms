// lib/database/db.ts
import { createClient, ClickHouseClient } from '@clickhouse/client';

let clickhouseInstance: ClickHouseClient | null = null;

function initClickHouse(): ClickHouseClient {
  if (clickhouseInstance) {
    return clickhouseInstance;
  }

  const host = process.env.CLICKHOUSE_HOST;
  const port = process.env.CLICKHOUSE_PORT;
  const user = process.env.CLICKHOUSE_USER;
  const password = process.env.CLICKHOUSE_PASSWORD;
  const database = process.env.CLICKHOUSE_DATABASE;

  if (!host || !port || !user || !password || !database) {
    throw new Error(
      `Missing ClickHouse env vars. Check: CLICKHOUSE_HOST, CLICKHOUSE_PORT, CLICKHOUSE_USER, CLICKHOUSE_PASSWORD, CLICKHOUSE_DATABASE`
    );
  }

  clickhouseInstance = createClient({
    url: `http://${host}:${port}`,
    username: user,
    password: password,
    database: database,
    request_timeout: 30000,
    compression: {
      response: true,
    },
  });

  return clickhouseInstance;
}

// Proxy object that lazily initializes ClickHouse
export const clickhouse = new Proxy({} as ClickHouseClient, {
  get(target, prop) {
    const client = initClickHouse();
    return (client as any)[prop];
  }
});