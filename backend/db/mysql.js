import mysql from 'mysql2/promise';

// Pool de conexões: reaproveita conexões abertas em vez de abrir uma por requisição.
const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORTA ?? 3306),
  user: process.env.DB_USUARIO,
  password: process.env.DB_SENHA,
  database: process.env.DB_NOME,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4'
});

export default db;
