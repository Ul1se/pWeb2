// Único punto de conexión a PostgreSQL; los modelos usan consultas parametrizadas.
const { Pool } = require('pg');
let pool;
function getPool(){if(!process.env.DATABASE_URL)throw Object.assign(new Error('Base de datos sin configurar'),{status:503});return pool ||= new Pool({connectionString:process.env.DATABASE_URL,max:5});}
const query=(text,values)=>getPool().query(text,values);
module.exports={query,getPool};
