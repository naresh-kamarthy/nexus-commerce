import mongoose, { Schema, type InferSchemaType } from "mongoose";
import { ROLES } from "@nexus/shared-types";

const userCredentialSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ROLES, required: true, default: "CUSTOMER" },
    status: { type: String, enum: ["ACTIVE", "SUSPENDED", "DELETED"], default: "ACTIVE" },
    tokenVersion: { type: Number, default: 0 }, // bumped on password change → invalidates access tokens
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date },
  },
  { timestamps: true, collection: "users" },
);

export type UserCredential = InferSchemaType<typeof userCredentialSchema> & { _id: mongoose.Types.ObjectId };
export const UserCredentialModel = mongoose.model("UserCredential", userCredentialSchema);
