import { Router } from "express";
import * as productApiController from "../controllers/productApiController.js";
const router=Router();
router.get("/",productApiController.list);
router.get("/:id",productApiController.detail);
router.post("/",productApiController.add);
router.put("/:id",productApiController.update);
router.delete("/:id",productApiController.remove);
export default router;
