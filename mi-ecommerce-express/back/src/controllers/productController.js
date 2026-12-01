const productService=require('../services/productService');
// MVC clásico: utiliza el mismo servicio que la API, pero genera HTML.
async function list(req,res){const page=Number(req.query.page||1);const {data,meta}=await productService.getProducts(page,20);res.render('products',{products:data,meta,user:req.session?.user||null});}
async function detail(req,res){const product=await productService.getProduct(req.params.id);res.render('product',{product,user:req.session?.user||null});}
module.exports={list,detail};
