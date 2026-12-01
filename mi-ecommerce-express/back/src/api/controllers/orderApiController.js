const service=require('../../services/orderService');
const list=async(req,res)=>res.json(await service.getOrders(req.user.id));
const detail=async(req,res)=>res.json(await service.getOrder(req.user.id,req.params.id));
const add=async(req,res)=>{const order=await service.create(req.user.id,req.body?.items);res.status(201).location('/api/v1/orders/'+order.id).json(order);};
module.exports={list,detail,add};
