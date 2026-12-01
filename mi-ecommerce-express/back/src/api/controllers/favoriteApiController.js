const service=require('../../services/favoriteService');
const list=async(req,res)=>res.json(await service.getFavorites(req.user.id));
const add=async(req,res)=>{await service.add(req.user.id,req.params.id);res.json({ok:true});};
const remove=async(req,res)=>{await service.remove(req.user.id,req.params.id);res.json({ok:true});};
module.exports={list,add,remove};
