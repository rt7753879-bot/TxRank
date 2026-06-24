/**
 * RANKING ALGORITHM
 * =================
 * Fair multi-factor composite score. A single large transaction
 * doesn't dominate — you need volume, frequency, consistency, AND recency.
 *
 * Components:
 *  1. Volume Score     (40%) — normalized total amount across all users
 *  2. Frequency Score  (30%) — normalized transaction count
 *  3. Consistency Score(20%) — inverse coefficient of variation (CV).
 *                              Low CV = consistent amounts = higher score.
 *                              Prevents gaming via erratic spikes.
 *  4. Recency Score    (10%) — exponential decay based on days since last tx.
 *                              Active users score higher.
 *
 * All components are min-max normalized to [0, 1] before weighting,
 * so no single metric dominates due to scale differences.
 */

const WEIGHTS = {
  volume: 0.40,
  frequency: 0.30,
  consistency: 0.20,
  recency: 0.10,
};

// Exponential decay half-life: 30 days
const RECENCY_HALF_LIFE_DAYS = 30;

function normalize(values) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max === min) return values.map(() => 1); // All equal → all score 1
  return values.map((v) => (v - min) / (max - min));
}

function computeConsistencyScore(summary) {
  const n = summary.totalTransactions;
  if (n < 2) return 1.0; // Only 1 transaction → perfectly "consistent"

  const mean = summary.totalAmount / n;
  if (mean === 0) return 1.0;

  // Variance from stored sumOfSquares: Var = E[X²] - (E[X])²
  const variance = summary.sumOfSquares / n - mean * mean;
  const stdDev = Math.sqrt(Math.max(variance, 0));
  const cv = stdDev / mean; // Coefficient of Variation

  // Convert CV to a score: lower CV → higher score (clamped to [0,1])
  // CV of 0 → score 1; CV of 2+ → score ~0
  return Math.max(0, 1 - cv / 2);
}

function computeRecencyScore(lastTransactionAt) {
  if (!lastTransactionAt) return 0;
  const daysSince = (Date.now() - new Date(lastTransactionAt).getTime()) / (1000 * 60 * 60 * 24);
  return Math.pow(0.5, daysSince / RECENCY_HALF_LIFE_DAYS); // Exponential decay
}

export function computeRankings(summaries) {
  if (!summaries || summaries.length === 0) return [];

  // Raw metric arrays
  const volumes = summaries.map((s) => s.totalAmount);
  const frequencies = summaries.map((s) => s.totalTransactions);
  const consistencies = summaries.map((s) => computeConsistencyScore(s));
  const recencies = summaries.map((s) => computeRecencyScore(s.lastTransactionAt));

  // Normalize each dimension
  const normVolume = normalize(volumes);
  const normFrequency = normalize(frequencies);
  const normConsistency = normalize(consistencies);
  const normRecency = normalize(recencies);

  return summaries.map((s, i) => {
    const rankingScore =
      WEIGHTS.volume * normVolume[i] +
      WEIGHTS.frequency * normFrequency[i] +
      WEIGHTS.consistency * normConsistency[i] +
      WEIGHTS.recency * normRecency[i];

    return {
      userId: s.userId,
      totalAmount: s.totalAmount,
      totalTransactions: s.totalTransactions,
      averageAmount: s.totalTransactions > 0 ? s.totalAmount / s.totalTransactions : 0,
      consistencyScore: consistencies[i],
      recencyScore: recencies[i],
      rankingScore,
    };
  });
}
