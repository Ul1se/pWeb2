import express from "express";
import cors from "cors";
import routes from "./routes.js";
// Middleware: procesa JSON y permite peticiones desde el frontend configurado.
const app=express();
app.use(cors({origin:process.env.FRONTEND_URL||"http://localhost:5173"}));
app.use(express.json());
app.use("/api",routes);
app.use((req,res)=>res.status(404).json({error:"Ruta no encontrada"}));
export default app;
