const service=require('../../services/statsService');
const summary=async(req,res)=>res.json(await service.getStats());
module.exports={summary};