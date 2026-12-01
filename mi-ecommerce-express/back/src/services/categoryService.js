const categoryModel=require('../models/categoryModel');
const {error,idOf}=require('./errors');
const nameOf=body=>{const name=String(body?.name||'').trim();if(!name||name.length>100)throw error(400,'Nombre inválido');return name;};
const getCategories=()=>categoryModel.findAll();
async function getCategory(id){const c=await categoryModel.findById(idOf(id));if(!c)throw error(404,'Categoría no encontrada');return c;}
const create=body=>categoryModel.create(nameOf(body));
async function update(id,body){const c=await categoryModel.update(idOf(id),nameOf(body));if(!c)throw error(404,'Categoría no encontrada');return c;}
async function remove(id){const c=await getCategory(id);if(!await categoryModel.remove(c.id))throw error(409,'La categoría contiene productos');}
module.exports={getCategories,getCategory,create,update,remove};