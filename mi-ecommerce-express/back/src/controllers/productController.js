const productService=require('../services/productService');
const {randomBytes}=require('node:crypto');
// MVC clásico: usa el mismo servicio que la API, pero genera HTML.
async function list(req,res){const page=Number(req.query.page||1);const {data,meta}=await productService.getProducts(page,20);req.session.csrf ||= randomBytes(32).toString('hex');res.render('products',{products:data,meta,user:req.session.user||null});}
async function detail(req,res){const product=await productService.getProduct(req.params.id);req.session.csrf ||= randomBytes(32).toString('hex');res.render('product',{product,csrf:req.session.csrf,user:req.session.user||null});}
module.exports={list,detail};
