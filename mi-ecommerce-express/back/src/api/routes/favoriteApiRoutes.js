const router=require('express').Router();
const c=require('../controllers/favoriteApiController');
const wrap=require('./asyncRoute');
const {verifyToken,requireAdmin}=require('../../middleware/auth');
router.use(verifyToken);router.get('/',wrap(c.list));router.post('/:id',wrap(c.add));router.delete('/:id',wrap(c.remove));
module.exports=router;
