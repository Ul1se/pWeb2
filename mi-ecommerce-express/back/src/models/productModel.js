const db=require('../../../bd/database');
const select='SELECT p.id,p.name,p.description,p.price,p.stock,p.category_id,p.image,p.emoji,p.featured,c.name AS category FROM products p LEFT JOIN categories c ON c.id=p.category_id';
// El modelo conoce SQL; ningún controlador necesita conocer la base de datos.
const findAll=async(limit,offset)=>(await db.query(select+' ORDER BY p.id LIMIT $1 OFFSET $2',[limit,offset])).rows;
const count=async()=>Number((await db.query('SELECT count(*) AS total FROM products')).rows[0].total);
const findById=async id=>(await db.query(select+' WHERE p.id=$1',[id])).rows[0];
const values=p=>[p.name,p.description,p.price,p.stock,p.category_id,p.emoji,p.image,p.featured];
const create=async p=>(await db.query('INSERT INTO products(name,description,price,stock,category_id,emoji,image,featured) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',values(p))).rows[0];
const update=async(id,p)=>(await db.query('UPDATE products SET name=$1,description=$2,price=$3,stock=$4,category_id=$5,emoji=$6,image=$7,featured=$8 WHERE id=$9 RETURNING *',[...values(p),id])).rows[0];
const remove=async id=>(await db.query('DELETE FROM products WHERE id=$1',[id])).rowCount>0;
module.exports={findAll,count,findById,create,update,remove};
