import express from "express";
import { runCode } from "../controllers/codeController.js";
import { protectRoute } from "../middlewares/protectRoute.js";

const router = express.Router();

router.post("/execute", protectRoute, runCode);

export default router;
