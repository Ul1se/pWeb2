const db=require('../../../bd/database');
const findAll=async user=>(await db.query('SELECT p.*,c.name AS category FROM favorites f JOIN products p ON p.id=f.product_id LEFT JOIN categories c ON c.id=p.category_id WHERE f.user_id=$1 ORDER BY f.created_at DESC',[user])).rows;
const add=(user,id)=>db.query('INSERT INTO favorites(user_id,product_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[user,id]);
const remove=(user,id)=>db.query('DELETE FROM favorites WHERE user_id=$1 AND product_id=$2',[user,id]);
module.exports={findAll,add,remove};
