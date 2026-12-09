import pg from 'pg';

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

// Neon closes idle connections. Without this handler that would crash the app.
pool.on('error', (err) => console.error('Database connection lost:', err.message));
