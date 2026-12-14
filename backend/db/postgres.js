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

// A Supabase encerra conexões paradas. Sem este tratamento, o erro emitido pelo
// pool derrubaria o servidor; com ele, a conexão é descartada e a próxima
// consulta abre uma nova.
db.on('error', (erro) => {
  console.error('Conexão com o banco perdida (o pool abrirá outra):', erro.message);
});

export default db;
