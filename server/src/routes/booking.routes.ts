import { Router } from "express";
import { BookingController } from "../controllers/BookingController";
import { authMiddleware } from "../middleware/auth.middleware";
import { staffOrAdminMiddleware } from "../middleware/staffOrAdmin.middleware";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();
const controller = new BookingController();

router.use(authMiddleware);

router.post("/", asyncHandler(controller.create));
router.get("/history", asyncHandler(controller.history));
router.get("/upcoming", asyncHandler(controller.upcoming));
router.get("/:id", asyncHandler(controller.getById));
router.put("/:id/cancel", asyncHandler(controller.cancel));

// Lifecycle transitions — STAFF or ADMIN only
router.put("/:id/pickup", staffOrAdminMiddleware, asyncHandler(controller.pickup));
router.put("/:id/return", staffOrAdminMiddleware, asyncHandler(controller.return));

export default router;
