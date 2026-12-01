const db=require('../../../bd/database');
const fields='id,name,email,role,avatar_url';
const findById=async id=>(await db.query('SELECT '+fields+' FROM users WHERE id=$1',[id])).rows[0];
const findByEmail=async email=>(await db.query('SELECT '+fields+',password_hash FROM users WHERE email=$1',[email])).rows[0];
const create=async(name,email,hash)=>(await db.query('INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING '+fields,[name,email,hash])).rows[0];
const updateHash=(id,hash)=>db.query('UPDATE users SET password_hash=$1 WHERE id=$2',[hash,id]);
const update=async(id,name,avatar)=>(await db.query('UPDATE users SET name=$1,avatar_url=$2 WHERE id=$3 RETURNING '+fields,[name,avatar,id])).rows[0];
module.exports={findById,findByEmail,create,updateHash,update};
