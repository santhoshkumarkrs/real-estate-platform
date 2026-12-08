import type { Request, Response } from "express";
import * as service from "../services/inquiry.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const createInquiry = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as {
    property_id: number;
    name: string;
    phone: string;
    message: string;
    website?: string;
  };

  // honeypot tripped -> pretend success so bots get no signal, store nothing
  if (body.website) {
    return res.status(201).json({ success: true, message: "Inquiry sent to the owner" });
  }

  const data = await service.createInquiry({
    propertyId: body.property_id,
    sender: req.user!,
    name: body.name,
    phone: body.phone,
    message: body.message,
  });
  res.status(201).json({ success: true, message: "Inquiry sent to the owner", data });
});

export const received = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit } = req.validated.query as { page: number; limit: number };
  res.json({ success: true, ...(await service.listReceived(req.user!.id, page, limit)) });
});

export const sent = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit } = req.validated.query as { page: number; limit: number };
  res.json({ success: true, ...(await service.listSent(req.user!.id, page, limit)) });
});
