import { Router } from "express";
import * as controller from "../controllers/property.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { writeLimiter } from "../middlewares/rateLimit.middleware.js";
import { uploadImages } from "../middlewares/upload.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  createPropertySchema,
  idParamSchema,
  listPropertiesSchema,
  mineSchema,
  similarSchema,
  updatePropertySchema,
} from "../validators/property.validator.js";

const router = Router();

// static paths must be declared before "/:id"
router.get("/meta/overview", controller.overview);
router.get("/meta/sitemap", controller.sitemap);
router.get("/mine", authenticate, validate(mineSchema), controller.myProperties);

router.get("/", validate(listPropertiesSchema), controller.listProperties);
router.post(
  "/",
  authenticate,
  writeLimiter,
  uploadImages, // multipart (images + fields) or plain JSON both work
  validate(createPropertySchema),
  controller.createProperty
);

router.get("/:id", validate(idParamSchema), controller.getProperty);
router.get("/:id/similar", validate(similarSchema), controller.getSimilar);
router.put(
  "/:id",
  authenticate,
  writeLimiter,
  uploadImages,
  validate(updatePropertySchema),
  controller.updateProperty
);
router.delete("/:id", authenticate, writeLimiter, validate(idParamSchema), controller.deleteProperty);

export default router;
