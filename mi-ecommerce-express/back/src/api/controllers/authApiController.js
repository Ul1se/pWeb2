const service=require('../../services/authService');
const register=async(req,res)=>res.status(201).json({user:await service.register(req.body)});
const login=async(req,res)=>res.json(await service.login(req.body));
const me=async(req,res)=>res.json(req.user);
const update=async(req,res)=>res.json(await service.updateProfile(req.user.id,req.body));
module.exports={register,login,me,update};
