const products=require('../models/productModel');const categories=require('../models/categoryModel');
async function getStats(){const [totalProducts,totalCategories]=await Promise.all([products.count(),categories.count()]);return {totalProducts,totalCategories};}
module.exports={getStats};