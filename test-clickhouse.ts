// test-clickhouse.ts
import { createClient } from '@clickhouse/client';

const client = createClient({
  host: 'http://108.136.164.190:8123',
  username: 'dms_user',
  password: 'Tg7#uAq9zX1pLr3Q',
  database: 'ramaputra',
});

async function test() {
  try {
    const result = await client.query({ query: 'SELECT 1', format: 'JSON' });
    const data = await result.json();
    console.log('✅ Connected! Data:', data);
  } catch (error) {
    console.error('❌ Connection failed:', error);
  }
}

test();
