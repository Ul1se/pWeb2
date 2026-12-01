const productModel=require('../models/productModel');
const {error,idOf}=require('./errors');
const {notifyProductChanged}=require('./realtimeService');
// El servicio valida las reglas de negocio y calcula la paginación.
async function getProducts(page=1,limit=20,filters={}){
 if(!Number.isSafeInteger(page)||page<1||!Number.isSafeInteger(limit)||limit<1||limit>100||!Number.isSafeInteger((page-1)*limit))throw error(400,'Paginación inválida');
 const clean={q:String(filters.q||'').trim().slice(0,120),category:String(filters.category||'').trim().slice(0,100),sort:String(filters.sort||'')};
 const filtered=clean.q||clean.category||['asc','desc'].includes(clean.sort);
 const [data,total]=await Promise.all(filtered?[productModel.search(clean,limit,(page-1)*limit),productModel.countFiltered(clean)]:[productModel.findAll(limit,(page-1)*limit),productModel.count()]);
 return {data,meta:{page,limit,total,totalPages:Math.ceil(total/limit)}};
}
async function getProduct(id){const p=await productModel.findById(idOf(id));if(!p)throw error(404,'Producto no encontrado');return p;}
function normalize(p={}){
 const name=String(p.name||'').trim(),price=Number(p.price),stock=Number(p.stock),category_id=idOf(p.category_id);
 if(!name||name.length>180||p.price==null||p.stock==null||!Number.isSafeInteger(price)||price<0||price>2147483647||!Number.isSafeInteger(stock)||stock<0||stock>2147483647)throw error(400,'Datos del producto inválidos');
 return {name,price,stock,category_id,description:String(p.description||'').slice(0,2000),emoji:p.emoji?String(p.emoji).slice(0,16):null,image:p.image?String(p.image).slice(0,1000):null,featured:Boolean(p.featured)};
}
async function create(body){const p=await productModel.create(normalize(body));await notifyProductChanged(p.id);return p;}
async function update(id,body){const p=await productModel.update(idOf(id),normalize(body));if(!p)throw error(404,'Producto no encontrado');await notifyProductChanged(p.id);return p;}
async function remove(id){id=idOf(id);if(!await productModel.remove(id))throw error(404,'Producto no encontrado');await notifyProductChanged(id);}
async function getRelated(id){return productModel.related(await getProduct(id));}
const getSuggested=()=>productModel.suggested();
module.exports={getProducts,getProduct,create,update,remove,normalize,getRelated,getSuggested};
