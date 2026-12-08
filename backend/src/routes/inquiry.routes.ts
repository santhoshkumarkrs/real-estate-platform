import { Router } from "express";
import * as controller from "../controllers/inquiry.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { inquiryLimiter } from "../middlewares/rateLimit.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { createInquirySchema, inquiryListSchema } from "../validators/inquiry.validator.js";

const router = Router();

router.post("/", authenticate, inquiryLimiter, validate(createInquirySchema), controller.createInquiry);
router.get("/received", authenticate, validate(inquiryListSchema), controller.received);
router.get("/sent", authenticate, validate(inquiryListSchema), controller.sent);

export default router;
