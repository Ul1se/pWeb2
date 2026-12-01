import { Router } from "express";
import handler from "./handlers.js";
// Cada endpoint declara explícitamente su método HTTP y recurso.
const router=Router();
const endpoints={get:["/health","/products","/categories","/auth/me","/favorites","/orders","/orders/:id"],post:["/auth/register","/auth/login","/favorites/:id","/orders","/products"],put:["/auth/profile","/products/:id"],delete:["/favorites/:id","/products/:id"]};
for(const [method,paths] of Object.entries(endpoints)) for(const path of paths) router[method](path,handler);
export default router;
