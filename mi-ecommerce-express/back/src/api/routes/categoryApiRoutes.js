const router=require('express').Router();
const c=require('../controllers/categoryApiController');
const wrap=require('./asyncRoute');
const {verifyToken,requireAdmin}=require('../../middleware/auth');
router.get('/',wrap(c.list));
module.exports=router;
