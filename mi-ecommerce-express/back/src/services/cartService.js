const products=require('./productService');
const {error,idOf}=require('./errors');
// La sesión guarda únicamente IDs y cantidades. Los precios se consultan en la BD.
async function summary(cart=[]){const items=[];for(const item of cart){try{const product=await products.getProduct(item.id);items.push({...product,quantity:item.quantity,subtotal:product.price*item.quantity});}catch(e){if(e.status!==404)throw e;}}return {items,count:items.reduce((sum,i)=>sum+i.quantity,0),total:items.reduce((sum,i)=>sum+i.subtotal,0)};}
async function change(cart=[],rawId,rawQuantity,increment=false){const id=idOf(rawId),qty=Number(rawQuantity);if(!Number.isInteger(qty)||qty<0||qty>100)throw error(400,'Cantidad inválida');const old=cart.find(i=>i.id===id)?.quantity||0;const quantity=increment?old+qty:qty;const remaining=cart.filter(i=>i.id!==id);if(!quantity)return remaining;const product=await products.getProduct(id);if(quantity>product.stock||quantity>100)throw error(409,'Stock insuficiente');if(remaining.length>=50)throw error(400,'Carrito completo');return [...remaining,{id,quantity}];}
module.exports={summary,change};
