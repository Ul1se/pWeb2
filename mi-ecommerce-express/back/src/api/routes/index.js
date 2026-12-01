import { Router } from "express";
import productRoutes from "./productApiRoutes.js";
import legacyRoutes from "../../../routes.js";
const router=Router();
router.use("/products",productRoutes);
router.use(legacyRoutes);
export default router;
