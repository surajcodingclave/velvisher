import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const CenterSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    city: { type: String, required: true, trim: true },
    state: { type: String, default: "", trim: true },
    pincode: { type: String, default: "", trim: true },
    address: { type: String, required: true, trim: true },
    capacity: { type: Number, required: true, min: 1 },
    contactName: { type: String, default: "", trim: true },
    phone: { type: String, default: "", trim: true },
    email: { type: String, default: "", lowercase: true, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export type CenterDocument = InferSchemaType<typeof CenterSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Center: Model<CenterDocument> =
  mongoose.models.Center ||
  mongoose.model<CenterDocument>("Center", CenterSchema);
