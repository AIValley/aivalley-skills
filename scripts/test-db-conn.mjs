import pg from 'pg';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const envPath = join(dirname(fileURLToPath(import.meta.url)), '..', '.env');
const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
const env = {};
for (const l of lines) {
  const m = l.match(/^([A-Z_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].trim().replace(/^"|"$/g, '');
}

function parse(url) {
  const u = new URL(url);
  return {
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    host: u.hostname,
    port: Number(u.port),
    database: u.pathname.replace('/', '') || 'postgres',
  };
}

for (const key of ['DATABASE_URL', 'DIRECT_URL']) {
  const cfg = parse(env[key]);
  console.log(`\n=== ${key} -> ${cfg.host}:${cfg.port} user=${cfg.user} db=${cfg.database} ===`);
  const client = new pg.Client({
    ...cfg,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15000,
  });
  try {
    await client.connect();
    console.log('  OK: connected');
    const r = await client.query('select current_user, current_database()');
    console.log(`  current_user=${r.rows[0].current_user} db=${r.rows[0].current_database}`);
  } catch (e) {
    console.log('  FAIL:', e.message);
  } finally {
    await client.end().catch(() => {});
  }
}
