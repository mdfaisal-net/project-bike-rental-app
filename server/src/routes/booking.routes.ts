import { Router } from "express";
import { BookingController } from "../controllers/BookingController";
import { authMiddleware } from "../middleware/auth.middleware";
import { adminMiddleware } from "../middleware/admin.middleware";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();
const controller = new BookingController();

router.use(authMiddleware);

router.post("/", asyncHandler(controller.create));
router.get("/history", asyncHandler(controller.history));
router.get("/upcoming", asyncHandler(controller.upcoming));
router.get("/:id", asyncHandler(controller.getById));
router.put("/:id/cancel", asyncHandler(controller.cancel));
router.put("/:id/pickup", adminMiddleware, asyncHandler(controller.pickup));
router.put("/:id/return", adminMiddleware, asyncHandler(controller.returnBike));

export default router;
