const db=require('../../../bd/database');
const findAll=async()=>(await db.query('SELECT id,name FROM categories ORDER BY id')).rows;
const findById=async id=>(await db.query('SELECT id,name FROM categories WHERE id=$1',[id])).rows[0];
const count=async()=>Number((await db.query('SELECT count(*) AS total FROM categories')).rows[0].total);
const create=async name=>(await db.query('INSERT INTO categories(name) VALUES($1) RETURNING id,name',[name])).rows[0];
const update=async(id,name)=>(await db.query('UPDATE categories SET name=$1 WHERE id=$2 RETURNING id,name',[name,id])).rows[0];
const remove=async id=>(await db.query('DELETE FROM categories WHERE id=$1 AND NOT EXISTS(SELECT 1 FROM products WHERE category_id=$1)',[id])).rowCount>0;
module.exports={findAll,findById,count,create,update,remove};