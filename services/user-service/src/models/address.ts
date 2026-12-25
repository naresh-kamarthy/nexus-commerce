import mongoose, { Schema } from "mongoose";

const addressDocSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    label: { type: String, trim: true, maxlength: 40 }, // "Home", "Work"…
    address: { type: Schema.Types.Mixed, required: true }, // validated by zod at API boundary
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "addresses" },
);

addressDocSchema.index({ userId: 1, isDefault: -1 });

export const AddressModel = mongoose.model("Address", addressDocSchema);
