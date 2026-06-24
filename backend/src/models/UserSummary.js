import mongoose from "mongoose";

/**
 * UserSummary is a denormalized, pre-aggregated document.
 * It's updated atomically on every transaction using MongoDB's
 * findOneAndUpdate with $inc/$max/$min operators — no full re-scan needed.
 *
 * This design means GET /summary/:userId is O(1) and GET /ranking is O(N users)
 * instead of O(N transactions) — scales much better.
 */
const userSummarySchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    totalTransactions: {
      type: Number,
      default: 0,
    },
    totalAmount: {
      type: Number,
      default: 0,
    },
    maxAmount: {
      type: Number,
      default: 0,
    },
    minAmount: {
      type: Number,
      default: Infinity,
    },
    // We store sum of squares to compute variance without re-scanning
    sumOfSquares: {
      type: Number,
      default: 0,
    },
    currenciesUsed: {
      type: [String],
      default: [],
    },
    firstTransactionAt: {
      type: Date,
      default: null,
    },
    lastTransactionAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

const UserSummary = mongoose.model("UserSummary", userSummarySchema);
export default UserSummary;
