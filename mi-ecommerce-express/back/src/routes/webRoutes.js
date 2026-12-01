const express=require('express');
const session=require('express-session');
const PgStore=require('connect-pg-simple')(session);
const {getPool}=require('../../../bd/database');
const {error}=require('../services/errors');
const wrap=require('../api/routes/asyncRoute');
const product=require('../controllers/productController');
const auth=require('../controllers/authController');
const router=express.Router();
// Las vistas públicas no necesitan sesión; las rutas de cuenta usan sesiones persistentes.
router.get('/',wrap(product.list));router.get('/products/:id',wrap(product.detail));
let sessionMiddleware;
router.use((req,res,next)=>{try{if(!process.env.SESSION_SECRET||process.env.SESSION_SECRET.length<32)throw error(503,'Sesiones sin configurar');sessionMiddleware ||= session({name:'ecommerce.sid',store:new PgStore({pool:getPool(),createTableIfMissing:true,pruneSessionInterval:false}),secret:process.env.SESSION_SECRET,resave:false,saveUninitialized:false,cookie:{path:'/ssr',httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:86400000}});sessionMiddleware(req,res,next);}catch(e){next(e);}});
router.use(express.urlencoded({extended:false,limit:'16kb'}));
router.get('/login',auth.form);router.get('/register',auth.form);router.post('/login',auth.csrf,wrap(auth.login));router.post('/register',auth.csrf,wrap(auth.register));router.get('/account',auth.account);router.post('/logout',auth.csrf,auth.logout);
module.exports=router;