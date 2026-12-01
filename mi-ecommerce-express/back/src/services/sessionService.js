const session=require('express-session');
const PgStore=require('connect-pg-simple')(session);
const {getPool}=require('../../../bd/database');
const {error}=require('./errors');
let parser;
function middleware(req,res,next){try{if(!process.env.SESSION_SECRET||process.env.SESSION_SECRET.length<32)throw error(503,'Sesiones sin configurar');parser ||= session({name:'ecommerce.sid',store:new PgStore({pool:getPool(),createTableIfMissing:true,pruneSessionInterval:false}),secret:process.env.SESSION_SECRET,resave:false,saveUninitialized:false,cookie:{path:'/ssr',httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:86400000}});parser(req,res,next);}catch(e){next(e);}}
module.exports={middleware};
