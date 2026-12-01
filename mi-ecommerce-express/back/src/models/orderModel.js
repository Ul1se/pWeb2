const db=require('../../../bd/database');
const findAll=async user=>(await db.query('SELECT id,total,status,created_at FROM orders WHERE user_id=$1 ORDER BY created_at DESC LIMIT 50',[user])).rows;
async function findById(user,id){const order=(await db.query('SELECT id,total,status,created_at FROM orders WHERE user_id=$1 AND id=$2',[user,id])).rows[0];if(!order)return null;order.items=(await db.query('SELECT oi.product_id,oi.quantity,oi.unit_price,p.name,p.emoji,p.image FROM order_items oi LEFT JOIN products p ON p.id=oi.product_id WHERE oi.order_id=$1 ORDER BY oi.id',[id])).rows;return order;}
// Transacción: bloquea filas, verifica stock y guarda pedido y descuento juntos.
async function create(user,items){
 const client=await db.getPool().connect();
 try{await client.query('BEGIN');const products=(await client.query('SELECT id,price,stock FROM products WHERE id=ANY($1::int[]) ORDER BY id FOR UPDATE',[items.map(i=>i.id)])).rows;
 if(products.length!==items.length||items.some(i=>products.find(p=>p.id===i.id).stock<i.quantity))throw Object.assign(new Error('Stock insuficiente'),{status:409});
 const total=items.reduce((sum,i)=>sum+products.find(p=>p.id===i.id).price*i.quantity,0);
 if(!Number.isSafeInteger(total)||total>2147483647)throw Object.assign(new Error('Total inválido'),{status:400});
 const order=(await client.query('INSERT INTO orders(user_id,total) VALUES($1,$2) RETURNING id,total,status',[user,total])).rows[0];
 for(const i of items){const p=products.find(p=>p.id===i.id);await client.query('INSERT INTO order_items(order_id,product_id,quantity,unit_price) VALUES($1,$2,$3,$4)',[order.id,i.id,i.quantity,p.price]);await client.query('UPDATE products SET stock=stock-$1 WHERE id=$2',[i.quantity,i.id]);}
 await client.query('COMMIT');return order;
 }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
}
module.exports={findAll,findById,create};
