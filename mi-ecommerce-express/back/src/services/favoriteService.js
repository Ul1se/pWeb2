const model=require('../models/favoriteModel');
const productModel=require('../models/productModel');
const {idOf,error}=require('./errors');
const getFavorites=user=>model.findAll(user);
async function add(user,id){id=idOf(id);if(!await productModel.findById(id))throw error(404,'Producto no encontrado');await model.add(user,id);}
const remove=(user,id)=>model.remove(user,idOf(id));
module.exports={getFavorites,add,remove};
