import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./config/swagger.js";
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middlewares/error.middleware.js";
import { globalLimiter } from "./middlewares/rateLimit.middleware.js";
import { uploadDir } from "./middlewares/upload.middleware.js";
import authRoutes from "./routes/auth.routes.js";
import inquiryRoutes from "./routes/inquiry.routes.js";
import propertyRoutes from "./routes/property.routes.js";

const app = express();

if (env.trustProxy) app.set("trust proxy", 1);
app.disable("x-powered-by");

// Swagger UI ships its own inline scripts/styles, so it is mounted before the strict helmet CSP.
app.get("/api-docs.json", (_req, res) => res.json(swaggerSpec));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, { customSiteTitle: "Real Estate API Docs" }));

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } })); // allow the Next.js app to show /uploads images
app.use(cors({ origin: env.clientUrls, credentials: true }));
app.use(globalLimiter);
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.use("/uploads", express.static(uploadDir, { maxAge: "7d" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

app.use("/api/auth", authRoutes);
app.use("/api/properties", propertyRoutes);
app.use("/api/inquiries", inquiryRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
