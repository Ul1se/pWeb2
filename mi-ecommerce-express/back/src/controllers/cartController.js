const cartService=require('../services/cartService');
const orderService=require('../services/orderService');
const {randomBytes}=require('node:crypto');
const events=require('../websocket/cartEvents');
function csrf(req){return req.session.csrf ||= randomBytes(32).toString('hex');}
async function list(req,res){res.render('cart',{cart:await cartService.summary(req.session.cart),csrf:csrf(req),user:req.session.user||null});}
async function data(req,res){res.json(await cartService.summary(req.session.cart));}
async function mutate(req,res){req.session.cart=req.body.action==='clear'?[]:await cartService.change(req.session.cart,req.body.id,req.body.quantity,req.body.action==='add');const cart=await cartService.summary(req.session.cart);await new Promise((resolve,reject)=>req.session.save(err=>err?reject(err):resolve()));events.emitCart(req.sessionID,cart);if(req.accepts(['html','json'])==='json')return res.json(cart);res.redirect('/ssr/cart');}
async function checkout(req,res){if(!req.session.user)return res.redirect('/ssr/login');res.render('checkout',{cart:await cartService.summary(req.session.cart),csrf:csrf(req)});}
async function confirm(req,res){if(!req.session.user)return res.redirect('/ssr/login');const order=await orderService.create(req.session.user.id,req.session.cart);req.session.cart=[];await new Promise((resolve,reject)=>req.session.save(err=>err?reject(err):resolve()));events.emitCart(req.sessionID,{count:0,total:0});res.render('receipt',{order});}
module.exports={list,data,mutate,checkout,confirm};
