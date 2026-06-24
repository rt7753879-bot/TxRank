import { v4 as uuidv4 } from "uuid";
import Transaction from "../models/Transaction.js";
import UserSummary from "../models/UserSummary.js";
import { transactionSchema } from "../utils/validators.js";
import { userLockManager } from "../utils/lockManager.js";
import { computeRankings } from "../utils/ranking.js";

// ─── POST /transaction ────────────────────────────────────────────────────────

export const createTransaction = async (req, res) => {
  // 1. Validate input with Zod
  const parseResult = transactionSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({
      success: false,
      error: "Validation failed",
      details: parseResult.error.errors.map((e) => ({
        field: e.path.join("."),
        message: e.message,
      })),
    });
  }

  const { userId, amount, currency, idempotencyKey, description } = parseResult.data;

  // 2. Per-user lock — prevents race conditions on concurrent writes
  return userLockManager.run(userId, async () => {
    // 3. Idempotency check — return existing result if key already used
    const existing = await Transaction.findOne({ idempotencyKey }).lean();
    if (existing) {
      return res.status(200).json({
        success: true,
        duplicate: true,
        message: "Duplicate request — original transaction returned.",
        data: {
          transactionId: existing.transactionId,
          userId: existing.userId,
          amount: existing.amount,
          currency: existing.currency,
          description: existing.description,
          status: existing.status,
          createdAt: existing.createdAt,
        },
      });
    }

    // 4. Abuse check: max 100 transactions per user per 60 seconds
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000);
    const recentCount = await Transaction.countDocuments({
      userId,
      createdAt: { $gte: oneMinuteAgo },
    });
    if (recentCount >= 100) {
      return res.status(429).json({
        success: false,
        error: "Rate limit exceeded: max 100 transactions per minute per user.",
      });
    }

    // 5. Create transaction
    const transactionId = `tx_${uuidv4().replace(/-/g, "")}`;
    const transaction = await Transaction.create({
      transactionId,
      userId,
      amount,
      currency,
      description,
      idempotencyKey,
      status: "success",
    });

    // 6. Atomically update UserSummary using MongoDB operators
    //    This is safe even under concurrent access for different users
    const now = new Date();
    await UserSummary.findOneAndUpdate(
      { userId },
      {
        $inc: {
          totalTransactions: 1,
          totalAmount: amount,
          sumOfSquares: amount * amount,
        },
        $max: { maxAmount: amount },
        $min: { minAmount: amount },
        $addToSet: { currenciesUsed: currency },
        $set: { lastTransactionAt: now },
        $setOnInsert: { firstTransactionAt: now },
      },
      { upsert: true, new: true }
    );

    return res.status(201).json({
      success: true,
      duplicate: false,
      message: "Transaction recorded successfully.",
      data: {
        transactionId: transaction.transactionId,
        userId: transaction.userId,
        amount: transaction.amount,
        currency: transaction.currency,
        description: transaction.description,
        status: transaction.status,
        createdAt: transaction.createdAt,
      },
    });
  });
};

// ─── GET /summary/:userId ─────────────────────────────────────────────────────

export const getUserSummary = async (req, res) => {
  const { userId } = req.params;

  // Basic userId format check
  if (!/^[a-zA-Z0-9_-]+$/.test(userId)) {
    return res.status(400).json({ success: false, error: "Invalid userId format." });
  }

  const summary = await UserSummary.findOne({ userId }).lean();
  if (!summary) {
    return res.status(404).json({
      success: false,
      error: `No data found for user '${userId}'.`,
    });
  }

  // Compute ranking score in context of all users
  const allSummaries = await UserSummary.find().lean();
  const rankings = computeRankings(allSummaries);
  const myRanking = rankings.find((r) => r.userId === userId);

  const averageAmount =
    summary.totalTransactions > 0 ? summary.totalAmount / summary.totalTransactions : 0;

  return res.status(200).json({
    success: true,
    data: {
      userId: summary.userId,
      totalTransactions: summary.totalTransactions,
      totalAmount: parseFloat(summary.totalAmount.toFixed(2)),
      averageAmount: parseFloat(averageAmount.toFixed(2)),
      maxAmount: parseFloat(summary.maxAmount.toFixed(2)),
      minAmount: summary.minAmount === Infinity ? 0 : parseFloat(summary.minAmount.toFixed(2)),
      currenciesUsed: summary.currenciesUsed,
      firstTransactionAt: summary.firstTransactionAt,
      lastTransactionAt: summary.lastTransactionAt,
      rankingScore: myRanking ? parseFloat(myRanking.rankingScore.toFixed(4)) : 0,
      consistencyScore: myRanking ? parseFloat(myRanking.consistencyScore.toFixed(4)) : 0,
      recencyScore: myRanking ? parseFloat(myRanking.recencyScore.toFixed(4)) : 0,
    },
  });
};

// ─── GET /ranking ─────────────────────────────────────────────────────────────

export const getRanking = async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 50, 200);
  if (isNaN(limit) || limit < 1) {
    return res.status(400).json({ success: false, error: "limit must be a positive integer." });
  }

  const allSummaries = await UserSummary.find().lean();

  if (allSummaries.length === 0) {
    return res.status(200).json({
      success: true,
      data: {
        generatedAt: new Date().toISOString(),
        totalUsers: 0,
        rankings: [],
        scoringWeights: { volume: "40%", frequency: "30%", consistency: "20%", recency: "10%" },
      },
    });
  }

  const ranked = computeRankings(allSummaries)
    .sort((a, b) => b.rankingScore - a.rankingScore)
    .slice(0, limit)
    .map((item, i) => ({
      rank: i + 1,
      userId: item.userId,
      totalAmount: parseFloat(item.totalAmount.toFixed(2)),
      totalTransactions: item.totalTransactions,
      averageAmount: parseFloat(item.averageAmount.toFixed(2)),
      consistencyScore: parseFloat(item.consistencyScore.toFixed(4)),
      recencyScore: parseFloat(item.recencyScore.toFixed(4)),
      rankingScore: parseFloat(item.rankingScore.toFixed(4)),
    }));

  return res.status(200).json({
    success: true,
    data: {
      generatedAt: new Date().toISOString(),
      totalUsers: allSummaries.length,
      scoringWeights: { volume: "40%", frequency: "30%", consistency: "20%", recency: "10%" },
      rankings: ranked,
    },
  });
};
