require('dotenv').config();
const express=require('express');
const cors=require('cors');
const apiRoutes=require('./src/api/routes');
const app=express();
app.set('view engine','ejs');
app.set('views',require('node:path').join(__dirname,'src/views'));
if(process.env.VERCEL)app.set('trust proxy',1);
// Middleware se ejecuta antes de llegar a las rutas.
app.use(cors({origin:process.env.FRONTEND_URL||'http://localhost:5173'}));
app.use(express.json({limit:'100kb'}));
app.use((req,res,next)=>{res.set('Cache-Control','no-store');next();});
app.use('/api/v1',apiRoutes);
app.use('/ssr',require('./src/routes/webRoutes'));
app.use((req,res)=>res.status(404).json({error:'Ruta no encontrada'}));
app.use((err,req,res,next)=>{const status=err.status||(['23505','23503'].includes(err.code)?409:500);if(status>=500)console.error(err.message);res.status(status).json({error:status===500?'Error interno del servidor':err.message});});
module.exports=app;
