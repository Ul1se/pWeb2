import * as productModel from "../models/productModel.js";
// Servicio: aplica paginación sin conocer HTTP.
export async function getProducts(page,limit){
 const products=await productModel.findAll();
 return {data:products.slice((page-1)*limit,page*limit),meta:{page,limit,total:products.length,totalPages:Math.ceil(products.length/limit)}};
}
export const getProduct=id=>productModel.findById(id);
