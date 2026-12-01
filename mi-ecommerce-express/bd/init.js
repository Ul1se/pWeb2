require('dotenv').config();const fs=require('node:fs');const path=require('node:path');const db=require('./database');
async function main(){try{await db.query(fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8'));console.log('Esquema inicializado');}finally{await db.getPool().end();}}main().catch(e=>{console.error(e.message);process.exitCode=1;});
