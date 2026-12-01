const db=require('../../../bd/database');
const findAll=async()=>(await db.query('SELECT id,name FROM categories ORDER BY id')).rows;
module.exports={findAll};
