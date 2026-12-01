import { neon } from "@neondatabase/serverless";
// Conexión diferida: evita inicializar Neon durante la compilación.
export const sql=(...args)=>neon(process.env.DATABASE_URL)(...args);
