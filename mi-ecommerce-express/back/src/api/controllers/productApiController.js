import * as productService from "../../services/productService.js";
import handler from "../../../handlers.js";
// Controlador: interpreta req y construye res; no ejecuta SQL.
export async function list(req,res,next){
 try{const page=Number(req.query.page)||1,limit=Number(req.query.limit)||20;
 if(!Number.isSafeInteger(page)||page<1||!Number.isSafeInteger(limit)||limit<1||limit>100)return res.status(400).json({error:"Paginación inválida"});
 return res.status(200).json(await productService.getProducts(page,limit));}catch(e){next(e)}
}
export async function detail(req,res,next){try{const id=Number(req.params.id);if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({error:"ID inválido"});const data=await productService.getProduct(id);return data?res.json({data}):res.status(404).json({error:"Producto no encontrado"});}catch(e){next(e)}}
// Se reutilizan temporalmente las operaciones de escritura con autorización existente.
export const add=handler,update=handler,remove=handler;
