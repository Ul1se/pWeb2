const router=require('express').Router();
const c=require('../controllers/productApiController');
const wrap=require('./asyncRoute');
const {verifyToken,requireAdmin}=require('../../middleware/auth');
router.get('/',wrap(c.list));router.get('/suggested',wrap(c.suggested));router.get('/:id/related',wrap(c.related));router.get('/:id',wrap(c.detail));router.post('/',verifyToken,requireAdmin,wrap(c.add));router.put('/:id',verifyToken,requireAdmin,wrap(c.update));router.delete('/:id',verifyToken,requireAdmin,wrap(c.remove));
module.exports=router;
