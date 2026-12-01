const authService=require('../services/authService');
const {randomBytes,timingSafeEqual}=require('node:crypto');
const {error}=require('../services/errors');
function form(req,res){req.session.csrf ||= randomBytes(32).toString('hex');res.render('login',{csrf:req.session.csrf,mode:req.path==='/register'?'register':'login'});}
function csrf(req,res,next){const expected=Buffer.from(req.session.csrf||''),actual=Buffer.from(String(req.body?.csrf||''));if(!expected.length||expected.length!==actual.length||!timingSafeEqual(expected,actual))return next(error(403,'Formulario inválido'));next();}
async function register(req,res){await authService.register(req.body);res.redirect('/ssr/login');}
async function login(req,res,next){const {user}=await authService.login(req.body);const cart=req.session.cart||[];req.session.regenerate(err=>{if(err)return next(err);req.session.user=user;req.session.cart=cart;req.session.csrf=randomBytes(32).toString('hex');req.session.save(err=>err?next(err):res.redirect('/ssr/account'));});}
function account(req,res){if(!req.session.user)return res.redirect('/ssr/login');res.render('account',{user:req.session.user,csrf:req.session.csrf});}
function logout(req,res,next){req.session.destroy(err=>{if(err)return next(err);res.clearCookie('ecommerce.sid',{path:'/ssr'});res.redirect('/ssr');});}
module.exports={form,csrf,register,login,account,logout};