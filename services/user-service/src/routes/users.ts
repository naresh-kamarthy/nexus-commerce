import { Router, type Router as RouterType } from "express";
import { z } from "zod";
import { ERROR_CODES, type Role } from "@nexus/shared-types";
import { address as addressZod, objectId } from "@nexus/validation";
import { ProfileModel } from "../models/profile.js";
import { AddressModel } from "../models/address.js";
import { requireAuth, requireInternal } from "../middleware/auth.js";
import mongoose from "mongoose";

export const usersRouter: RouterType = Router();
export const internalRouter: RouterType = Router();

function apiError(res: import("express").Response, status: number, code: string, message: string) {
  return res.status(status).json({ success: false, error: { code, message } });
}

const updateMeSchema = z.object({
  displayName: z.string().min(1).max(120).optional(),
  phone: z.string().max(20).optional(),
  avatarUrl: z.string().url().optional(),
});

const createAddressSchema = z.object({
  label: z.string().max(40).optional(),
  address: addressZod,
  isDefault: z.boolean().optional(),
});

// ---------- Internal: provisioning (called by auth-service on register) ----------
internalRouter.post("/users", requireInternal, async (req, res) => {
  const parsed = z
    .object({
      userId: objectId,
      email: z.string().email(),
      displayName: z.string().max(120).optional(),
      role: z.string(),
    })
    .safeParse(req.body);
  if (!parsed.success) return apiError(res, 400, ERROR_CODES.VALIDATION, "Invalid payload");
  const { userId, email, displayName, role } = parsed.data;

  const existing = await ProfileModel.findOne({ userId: new mongoose.Types.ObjectId(userId) }).lean();
  if (existing) return res.json({ success: true, data: { id: existing._id.toString(), existed: true } });

  const profile = await ProfileModel.create({
    userId: new mongoose.Types.ObjectId(userId),
    email,
    displayName,
    role: role as Role,
  });
  return res.status(201).json({ success: true, data: { id: profile._id.toString() } });
});

// ---------- Self-service profile ----------
usersRouter.get("/me", requireAuth, async (req, res) => {
  const profile = await ProfileModel.findOne({ userId: new mongoose.Types.ObjectId(req.auth!.sub) }).lean();
  if (!profile) return apiError(res, 404, ERROR_CODES.NOT_FOUND, "Profile not found");
  return res.json({
    success: true,
    data: {
      id: profile._id.toString(),
      userId: profile.userId.toString(),
      email: profile.email,
      displayName: profile.displayName,
      phone: profile.phone,
      avatarUrl: profile.avatarUrl,
      role: profile.role,
    },
  });
});

usersRouter.patch("/me", requireAuth, async (req, res) => {
  const parsed = updateMeSchema.safeParse(req.body);
  if (!parsed.success) return apiError(res, 400, ERROR_CODES.VALIDATION, parsed.error.issues[0]?.message ?? "Invalid input");
  const profile = await ProfileModel.findOneAndUpdate(
    { userId: new mongoose.Types.ObjectId(req.auth!.sub) },
    { $set: parsed.data },
    { new: true },
  ).lean();
  if (!profile) return apiError(res, 404, ERROR_CODES.NOT_FOUND, "Profile not found");
  return res.json({ success: true, data: { displayName: profile.displayName, phone: profile.phone, avatarUrl: profile.avatarUrl } });
});

// ---------- Addresses ----------
usersRouter.get("/me/addresses", requireAuth, async (req, res) => {
  const items = await AddressModel.find({ userId: new mongoose.Types.ObjectId(req.auth!.sub) }).sort({ isDefault: -1, createdAt: 1 }).lean();
  return res.json({ success: true, data: items.map((a) => ({ id: a._id.toString(), label: a.label, address: a.address, isDefault: a.isDefault })) });
});

usersRouter.post("/me/addresses", requireAuth, async (req, res) => {
  const parsed = createAddressSchema.safeParse(req.body);
  if (!parsed.success) return apiError(res, 400, ERROR_CODES.VALIDATION, parsed.error.issues[0]?.message ?? "Invalid address");
  const userId = new mongoose.Types.ObjectId(req.auth!.sub);
  if (parsed.data.isDefault) {
    await AddressModel.updateMany({ userId }, { $set: { isDefault: false } });
  }
  const doc = await AddressModel.create({ userId, ...parsed.data });
  return res.status(201).json({ success: true, data: { id: doc._id.toString() } });
});

usersRouter.patch("/me/addresses/:id", requireAuth, async (req, res) => {
  const parsed = createAddressSchema.partial().safeParse(req.body);
  if (!parsed.success) return apiError(res, 400, ERROR_CODES.VALIDATION, "Invalid address");
  const userId = new mongoose.Types.ObjectId(req.auth!.sub);
  if (parsed.data.isDefault) {
    await AddressModel.updateMany({ userId }, { $set: { isDefault: false } });
  }
  const doc = await AddressModel.findOneAndUpdate(
    { _id: req.params.id, userId },
    { $set: parsed.data },
    { new: true },
  ).lean();
  if (!doc) return apiError(res, 404, ERROR_CODES.NOT_FOUND, "Address not found");
  return res.json({ success: true, data: { id: doc._id.toString() } });
});

usersRouter.delete("/me/addresses/:id", requireAuth, async (req, res) => {
  const result = await AddressModel.deleteOne({ _id: req.params.id, userId: new mongoose.Types.ObjectId(req.auth!.sub) });
  if (result.deletedCount === 0) return apiError(res, 404, ERROR_CODES.NOT_FOUND, "Address not found");
  return res.json({ success: true, data: { deleted: true } });
});
