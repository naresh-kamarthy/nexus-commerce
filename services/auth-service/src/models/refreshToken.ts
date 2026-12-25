import mongoose, { Schema } from "mongoose";
import { createHash, randomBytes, randomUUID } from "node:crypto";

const refreshTokenSchema = new Schema(
  {
    jti: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    familyId: { type: String, required: true, index: true }, // reuse detection revokes whole family
    tokenHash: { type: String, required: true, unique: true }, // sha256 of opaque token
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date },
    replacedByJti: { type: String },
    userAgent: String,
    ip: String,
  },
  { timestamps: true, collection: "refresh_tokens" },
);

// TTL cleanup of expired tokens
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RefreshTokenModel = mongoose.model("RefreshToken", refreshTokenSchema);

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function generateRefreshToken(): { token: string; jti: string; familyId: string } {
  return {
    token: randomBytes(48).toString("base64url"),
    jti: randomUUID(),
    familyId: randomUUID(),
  };
}
