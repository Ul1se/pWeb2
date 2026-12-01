const router=require('express').Router();
const c=require('../controllers/orderApiController');
const wrap=require('./asyncRoute');
const {verifyToken,requireAdmin}=require('../../middleware/auth');
router.use(verifyToken);router.get('/',wrap(c.list));router.get('/:id',wrap(c.detail));router.post('/',wrap(c.add));
module.exports=router;
