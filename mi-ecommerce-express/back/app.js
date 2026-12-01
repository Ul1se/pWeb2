import express from "express";
import cors from "cors";
import routes from "./routes.js";
import apiRoutes from "./src/api/routes/index.js";
// Middleware: procesa JSON y permite peticiones desde el frontend configurado.
const app=express();
app.use(cors({origin:process.env.FRONTEND_URL||"http://localhost:5173"}));
app.use(express.json());
app.use("/api/v1",apiRoutes);
app.use("/api",routes); // Compatibilidad temporal con clientes anteriores.
app.use((req,res)=>res.status(404).json({error:"Ruta no encontrada"}));
app.use((err,req,res,next)=>{console.error(err.message);res.status(500).json({error:"Error del servidor"});});
export default app;
