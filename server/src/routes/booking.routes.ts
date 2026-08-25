import { Router } from "express";
import { BookingController } from "../controllers/BookingController";
import { authMiddleware } from "../middleware/auth.middleware";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();
const controller = new BookingController();

router.use(authMiddleware);

router.post("/", asyncHandler(controller.create));
router.get("/history", asyncHandler(controller.history));
router.get("/upcoming", asyncHandler(controller.upcoming));
router.get("/:id", asyncHandler(controller.getById));
router.put("/:id/check-in", asyncHandler(controller.checkIn));
router.put("/:id/check-out", asyncHandler(controller.checkOut));
router.put("/:id/cancel", asyncHandler(controller.cancel));

export default router;
