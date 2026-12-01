// Neon mantiene la persistencia en PostgreSQL. La URL es privada y solo se usa en el servidor.
import { neon } from "@neondatabase/serverless";
export const sql = neon(process.env.DATABASE_URL);
