const model=require('../models/orderModel');
const {error,idOf}=require('./errors');
const {notifyProductChanged}=require('./realtimeService');
function normalize(items){if(!Array.isArray(items)||!items.length||items.length>50)throw error(400,'Carrito inválido');const merged=new Map();for(const item of items){const id=idOf(item?.id),qty=Number(item?.quantity);if(!Number.isInteger(qty)||qty<1||qty>100)throw error(400,'Cantidad inválida');const sum=(merged.get(id)||0)+qty;if(sum>100)throw error(400,'Cantidad máxima 100');merged.set(id,sum);}return [...merged].map(([id,quantity])=>({id,quantity}));}
const getOrders=user=>model.findAll(user);
async function getOrder(user,id){const order=await model.findById(user,idOf(id));if(!order)throw error(404,'Pedido no encontrado');return order;}
async function create(user,items){const list=normalize(items),order=await model.create(user,list);await Promise.all(list.map(i=>notifyProductChanged(i.id)));return order;}
module.exports={getOrders,getOrder,create,normalize};
