import type { Request, Response } from "express";
import { publicPathFor } from "../middlewares/upload.middleware.js";
import * as service from "../services/property.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import type {
  ListPropertiesQuery,
  PropertyInput,
  UpdatePropertyInput,
} from "../validators/property.validator.js";

const uploadedUrls = (req: Request) =>
  ((req.files as Express.Multer.File[] | undefined) ?? []).map((f) => publicPathFor(f.filename));

// Listings change whenever an owner creates, edits or deletes one, so browsers must always revalidate.
const noStore = (res: Response) => res.set("Cache-Control", "no-store");

export const listProperties = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.listProperties(req.validated.query as ListPropertiesQuery);
  noStore(res);
  res.json({ success: true, ...result });
});

export const getProperty = asyncHandler(async (req: Request, res: Response) => {
  const data = await service.getPropertyById(req.validated.params.id);
  noStore(res);
  res.json({ success: true, data });
});

export const getSimilar = asyncHandler(async (req: Request, res: Response) => {
  const data = await service.getSimilarProperties(req.validated.params.id, req.validated.query.limit);
  noStore(res);
  res.json({ success: true, data });
});

export const createProperty = asyncHandler(async (req: Request, res: Response) => {
  const images = uploadedUrls(req);
  const data = await service.createProperty(req.user!.id, req.body as PropertyInput, images);
  res.status(201).json({ success: true, data });
});

export const updateProperty = asyncHandler(async (req: Request, res: Response) => {
  const data = await service.updateProperty(
    req.validated.params.id,
    req.user!.id,
    req.body as UpdatePropertyInput,
    uploadedUrls(req)
  );
  res.json({ success: true, data });
});

export const deleteProperty = asyncHandler(async (req: Request, res: Response) => {
  await service.deleteProperty(req.validated.params.id, req.user!.id);
  res.json({ success: true, message: "Property deleted" });
});

export const myProperties = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit } = req.validated.query as { page: number; limit: number };
  res.json({ success: true, ...(await service.listMyProperties(req.user!.id, page, limit)) });
});

export const overview = asyncHandler(async (_req: Request, res: Response) => {
  noStore(res);
  res.json({ success: true, data: await service.getOverview() });
});

export const sitemap = asyncHandler(async (_req: Request, res: Response) => {
  res.set("Cache-Control", "public, max-age=300");
  res.json({ success: true, data: await service.getSitemapEntries() });
});

