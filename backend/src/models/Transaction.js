import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
      max: 1_000_000,
    },
    currency: {
      type: String,
      required: true,
      uppercase: true,
      length: 3,
      default: "USD",
    },
    description: {
      type: String,
      trim: true,
      maxlength: 256,
      default: "",
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,   // DB-level uniqueness guarantee
      index: true,
    },
    status: {
      type: String,
      enum: ["success", "failed"],
      default: "success",
    },
  },
  {
    timestamps: true, // createdAt, updatedAt added automatically
  }
);

// Compound index for fast user+time queries (used in ranking recency)
transactionSchema.index({ userId: 1, createdAt: -1 });

const Transaction = mongoose.model("Transaction", transactionSchema);
export default Transaction;
