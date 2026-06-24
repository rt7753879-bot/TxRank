import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { getRanking } from "../services/api";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { BarChart3, RefreshCw, Trophy, Info, TrendingUp } from "lucide-react";

const MEDAL = ["🥇", "🥈", "🥉"];
const BAR_COLORS = ["#6366f1", "#8b5cf6", "#06b6d4", "#10b981", "#f59e0b", "#ef4444"];

export default function RankingPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchRanking = async () => {
    setLoading(true);
    try {
      const res = await getRanking(20);
      setData(res.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRanking(); }, []);

  const chartData = data?.rankings?.slice(0, 10).map((r) => ({
    name: r.userId.length > 10 ? r.userId.slice(0, 10) + "…" : r.userId,
    score: parseFloat((r.rankingScore * 100).toFixed(1)),
    amount: r.totalAmount,
    txns: r.totalTransactions,
  }));

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-indigo-400" />
            Leaderboard
          </h1>
          <p className="text-gray-400 mt-1 text-sm">Multi-factor ranking: volume, frequency, consistency & recency</p>
        </div>
        <button
          onClick={fetchRanking}
          disabled={loading}
          className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-300 px-4 py-2 rounded-xl text-sm transition"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Scoring weights */}
      <div className="bg-indigo-950 border border-indigo-800 rounded-xl p-4 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Info className="w-4 h-4 text-indigo-400" />
          <span className="text-indigo-300 text-sm font-medium">Scoring Formula</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Volume", weight: "40%", desc: "Total amount" },
            { label: "Frequency", weight: "30%", desc: "Transaction count" },
            { label: "Consistency", weight: "20%", desc: "Steady amounts" },
            { label: "Recency", weight: "10%", desc: "Recent activity" },
          ].map((w) => (
            <div key={w.label} className="bg-indigo-900/40 rounded-lg p-2.5 text-center">
              <p className="text-indigo-200 font-bold text-lg">{w.weight}</p>
              <p className="text-indigo-300 text-xs font-medium">{w.label}</p>
              <p className="text-indigo-500 text-xs">{w.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {loading && !data && (
        <div className="flex items-center justify-center py-24">
          <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin" />
        </div>
      )}

      {data && data.totalUsers === 0 && (
        <div className="text-center py-24 text-gray-500">
          <Trophy className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-lg">No users yet. Submit some transactions to see rankings!</p>
        </div>
      )}

      {data && data.totalUsers > 0 && (
        <div className="space-y-6">
          {/* Chart */}
          <div className="bg-gray-800 border border-gray-700 rounded-2xl p-6">
            <h2 className="text-white font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-400" />
              Top 10 — Ranking Score (×100)
            </h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <XAxis dataKey="name" tick={{ fill: "#9ca3af", fontSize: 11 }} />
                <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: "#1f2937", border: "1px solid #374151", borderRadius: 8 }}
                  labelStyle={{ color: "#e5e7eb" }}
                  itemStyle={{ color: "#a5b4fc" }}
                  formatter={(val, name) => [val, name === "score" ? "Score ×100" : name]}
                />
                <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                  {chartData.map((_, i) => (
                    <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Table */}
          <div className="bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-700 bg-gray-900/50">
                    {["Rank", "User", "Score", "Total Amount", "Transactions", "Avg Amount", "Consistency", "Recency"].map((h) => (
                      <th key={h} className="text-left text-xs text-gray-400 font-medium px-4 py-3 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.rankings.map((r) => (
                    <tr key={r.userId} className="border-b border-gray-700/50 hover:bg-gray-700/30 transition">
                      <td className="px-4 py-3 text-white font-bold">
                        {r.rank <= 3 ? MEDAL[r.rank - 1] : `#${r.rank}`}
                      </td>
                      <td className="px-4 py-3 text-indigo-300 font-mono font-medium">{r.userId}</td>
                      <td className="px-4 py-3">
                        <span className="bg-indigo-600/20 text-indigo-300 font-semibold px-2 py-0.5 rounded text-xs">
                          {(r.rankingScore * 100).toFixed(1)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-white">${r.totalAmount.toLocaleString()}</td>
                      <td className="px-4 py-3 text-white">{r.totalTransactions}</td>
                      <td className="px-4 py-3 text-white">${r.averageAmount.toFixed(2)}</td>
                      <td className="px-4 py-3 text-green-400">{(r.consistencyScore * 100).toFixed(0)}%</td>
                      <td className="px-4 py-3 text-blue-400">{(r.recencyScore * 100).toFixed(0)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-3 border-t border-gray-700 flex justify-between items-center">
              <p className="text-gray-500 text-xs">{data.totalUsers} users total</p>
              <p className="text-gray-500 text-xs">Updated: {new Date(data.generatedAt).toLocaleTimeString()}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
