const service=require('../../services/categoryService');
const list=async(req,res)=>res.json(await service.getCategories());
const detail=async(req,res)=>res.json({data:await service.getCategory(req.params.id)});
const add=async(req,res)=>{const data=await service.create(req.body);res.status(201).location('/api/v1/categories/'+data.id).json({data});};
const update=async(req,res)=>res.json({data:await service.update(req.params.id,req.body)});
const remove=async(req,res)=>{await service.remove(req.params.id);res.json({ok:true});};
module.exports={list,detail,add,update,remove};