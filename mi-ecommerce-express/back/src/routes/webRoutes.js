const express=require('express');
const {middleware:session}=require('../services/sessionService');
const wrap=require('../api/routes/asyncRoute');
const product=require('../controllers/productController');
const auth=require('../controllers/authController');
const cart=require('../controllers/cartController');
const router=express.Router();
// SSR: la sesión se comparte entre todas las pestañas del mismo navegador.
router.use(session);router.use(express.urlencoded({extended:false,limit:'16kb'}));
router.get('/',wrap(product.list));router.get('/products/:id',wrap(product.detail));
router.get('/login',auth.form);router.get('/register',auth.form);router.post('/login',auth.csrf,wrap(auth.login));router.post('/register',auth.csrf,wrap(auth.register));router.get('/account',auth.account);router.post('/logout',auth.csrf,auth.logout);
router.get('/cart',wrap(cart.list));router.get('/cart/data',wrap(cart.data));router.post('/cart',auth.csrf,wrap(cart.mutate));router.get('/checkout',wrap(cart.checkout));router.post('/checkout',auth.csrf,wrap(cart.confirm));
module.exports=router;
