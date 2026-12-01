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
// Filtros parametrizados y orden limitado a valores permitidos.
function conditions({q='',category=''}={}){return {where:' WHERE ($1=\'\' OR position(lower($1) in lower(p.name))>0) AND ($2=\'\' OR lower(c.name)=lower($2))',args:[q,category]};}
async function search(filters,limit,offset){const {where,args}=conditions(filters);const order=filters.sort==='asc'?'p.price ASC,p.id':filters.sort==='desc'?'p.price DESC,p.id':'p.id';return (await db.query(select+where+' ORDER BY '+order+' LIMIT $3 OFFSET $4',[...args,limit,offset])).rows;}
async function countFiltered(filters){const {where,args}=conditions(filters);return Number((await db.query('SELECT count(*) AS total FROM products p LEFT JOIN categories c ON c.id=p.category_id'+where,args)).rows[0].total);}
const related=async p=>(await db.query(select+' WHERE p.category_id=$1 AND p.id<>$2 ORDER BY p.id LIMIT 4',[p.category_id,p.id])).rows;
const suggested=async()=>(await db.query(select+' WHERE p.stock>0 ORDER BY p.featured DESC,p.id LIMIT 4')).rows;
module.exports={findAll,count,findById,create,update,remove,search,countFiltered,related,suggested};
