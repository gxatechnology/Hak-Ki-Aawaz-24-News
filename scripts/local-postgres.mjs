import EmbeddedPostgres from 'embedded-postgres';
import path from 'node:path';
import fs from 'node:fs';

const dataDir = path.resolve(process.cwd(), '.local-pgdata');
fs.mkdirSync(dataDir, { recursive: true });

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: 'postgres',
  password: 'postgres',
  port: 5433,
  persistent: true,
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
});

async function run() {
  const isInit = fs.existsSync(path.join(dataDir, 'PG_VERSION'));
  if (!isInit) {
    console.log('[local-pg] Initializing new PostgreSQL cluster in .local-pgdata...');
    await pg.initialise();
  }
  console.log('[local-pg] Starting PostgreSQL on 127.0.0.1:5433...');
  await pg.start();
  try {
    await pg.createDatabase('hka_dev');
    console.log('[local-pg] Created database hka_dev.');
  } catch {
    console.log('[local-pg] Database hka_dev already exists.');
  }
  console.log('[local-pg] Ready! Press Ctrl+C to stop cleanly.');

  const shutdown = async () => {
    console.log('\n[local-pg] Stopping PostgreSQL...');
    await pg.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

run().catch((err) => {
  console.error('[local-pg] Failed:', err);
  process.exit(1);
});
