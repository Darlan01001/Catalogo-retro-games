import pg from 'pg';

const { Pool } = pg;

// Pool de conexões: reaproveita conexões abertas em vez de abrir uma por requisição.
// DATABASE_URL vem do painel da Supabase (Connect → Session pooler).
const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  // A Supabase exige SSL. Para um PostgreSQL local sem SSL, use DB_SSL=false no .env.
  ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
  max: 10
});

export default db;
