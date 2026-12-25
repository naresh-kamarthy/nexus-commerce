import mongoose, { Schema, type InferSchemaType } from "mongoose";
import { ROLES } from "@nexus/shared-types";

const profileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true, unique: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    displayName: { type: String, trim: true, maxlength: 120 },
    phone: { type: String, trim: true },
    avatarUrl: { type: String },
    role: { type: String, enum: ROLES, required: true },
    // memberships: links to seller stores / warehouse assignments (scoped RBAC, Phase 6)
    sellerIds: { type: [Schema.Types.ObjectId], default: [] },
    warehouseIds: { type: [Schema.Types.ObjectId], default: [] },
    status: { type: String, enum: ["ACTIVE", "SUSPENDED", "DELETED"], default: "ACTIVE" },
  },
  { timestamps: true, collection: "profiles" },
);

export type Profile = InferSchemaType<typeof profileSchema> & { _id: mongoose.Types.ObjectId };
export const ProfileModel = mongoose.model("Profile", profileSchema);
