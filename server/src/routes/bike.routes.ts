import { Router } from "express";
import { BikeController } from "../controllers/BikeController";
import { authMiddleware } from "../middleware/auth.middleware";
import { adminMiddleware } from "../middleware/admin.middleware";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();
const controller = new BikeController();

// Public routes (browsing bikes does not require auth)
router.get("/status", asyncHandler(controller.getStatuses));
router.get("/", asyncHandler(controller.search));
router.get("/:id", asyncHandler(controller.getById));

// Admin-only management routes
router.post("/", authMiddleware, adminMiddleware, asyncHandler(controller.create));
router.put("/:id", authMiddleware, adminMiddleware, asyncHandler(controller.update));
router.delete("/:id", authMiddleware, adminMiddleware, asyncHandler(controller.remove));

export default router;
