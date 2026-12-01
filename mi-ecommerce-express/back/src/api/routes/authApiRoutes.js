const router=require('express').Router();
const c=require('../controllers/authApiController');
const wrap=require('./asyncRoute');
const {verifyToken,requireAdmin}=require('../../middleware/auth');
router.post('/register',wrap(c.register));router.post('/login',wrap(c.login));router.get('/me',verifyToken,wrap(c.me));router.put('/profile',verifyToken,wrap(c.update));
module.exports=router;
