const productService=require('../../services/productService');
// Controlador: interpreta la petición y responde JSON; no usa SQL.
async function list(req,res){const page=req.query.page===undefined?1:Number(req.query.page),limit=req.query.limit===undefined?20:Number(req.query.limit);res.status(200).json(await productService.getProducts(page,limit,req.query));}
async function detail(req,res){res.json({data:await productService.getProduct(req.params.id)});}
async function add(req,res){const data=await productService.create(req.body);res.status(201).location('/api/v1/products/'+data.id).json({data});}
async function update(req,res){res.json({data:await productService.update(req.params.id,req.body)});}
async function remove(req,res){await productService.remove(req.params.id);res.json({ok:true});}
async function related(req,res){res.json({data:await productService.getRelated(req.params.id)});}
async function suggested(req,res){res.json({data:await productService.getSuggested()});}
module.exports={list,detail,add,update,remove,related,suggested};
