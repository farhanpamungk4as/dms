import { createClient } from '@clickhouse/client';
import dotenv from 'dotenv';

// Load environment variables based on environment
if (process.env.NEXT_PUBLIC_ENV === 'staging') {
  dotenv.config({ path: '.env.staging' });
} else if (process.env.NODE_ENV === 'production') {
  dotenv.config({ path: '.env.production' });
}
dotenv.config(); // fallback to .env

export const clickhouse = createClient({
  url: `http://${process.env.CLICKHOUSE_HOST}:${process.env.CLICKHOUSE_PORT}`,
  username: process.env.CLICKHOUSE_USER!,
  password: process.env.CLICKHOUSE_PASSWORD!,
  database: process.env.CLICKHOUSE_DATABASE!,
});
