const categoryModel=require('../../models/categoryModel');
const list=async(req,res)=>res.json(await categoryModel.findAll());
module.exports={list};
