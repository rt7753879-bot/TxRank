import { useState } from "react";
import toast from "react-hot-toast";
import { getUserSummary } from "../services/api";
import { Search, RefreshCw, TrendingUp, Activity, Star, DollarSign, Clock, Globe } from "lucide-react";

export default function SummaryPage() {
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!userId.trim()) return toast.error("Enter a User ID");
    setLoading(true);
    setData(null);
    try {
      const res = await getUserSummary(userId.trim());
      setData(res.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Search className="w-6 h-6 text-indigo-400" />
          User Summary
        </h1>
        <p className="text-gray-400 mt-1 text-sm">
          Look up aggregated stats and ranking score for any user.
        </p>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-3 mb-8">
        <input
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          placeholder="Enter User ID (e.g. alice_123)"
          className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
        />
        <button
          type="submit"
          disabled={loading}
          className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-semibold px-6 py-3 rounded-xl transition flex items-center gap-2"
        >
          {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          Search
        </button>
      </form>

      {/* Result */}
      {data && (
        <div className="space-y-4">
          {/* User header */}
          <div className="bg-gray-800 border border-gray-700 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-gray-400 text-sm">User ID</p>
                <h2 className="text-xl font-bold text-white font-mono">{data.userId}</h2>
              </div>
              <div className="text-right">
                <p className="text-gray-400 text-sm mb-1">Ranking Score</p>
                <div className="flex items-center gap-1 justify-end">
                  <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                  <span className="text-2xl font-bold text-yellow-400">{data.rankingScore?.toFixed(4)}</span>
                </div>
              </div>
            </div>

            {/* Score breakdown */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <ScoreBar label="Consistency" value={data.consistencyScore} color="indigo" />
              <ScoreBar label="Recency" value={data.recencyScore} color="green" />
            </div>
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-2 gap-4">
            <StatCard icon={Activity} color="indigo" label="Total Transactions" value={data.totalTransactions} />
            <StatCard icon={DollarSign} color="green" label="Total Amount" value={`$${data.totalAmount?.toLocaleString()}`} />
            <StatCard icon={TrendingUp} color="yellow" label="Average Amount" value={`$${data.averageAmount?.toLocaleString()}`} />
            <StatCard icon={Globe} color="purple" label="Currencies Used" value={data.currenciesUsed?.join(", ") || "—"} />
          </div>

          {/* Min / Max */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-800 border border-gray-700 rounded-xl p-4">
              <p className="text-gray-400 text-xs mb-1">Min Amount</p>
              <p className="text-white font-semibold text-lg">${data.minAmount?.toLocaleString()}</p>
            </div>
            <div className="bg-gray-800 border border-gray-700 rounded-xl p-4">
              <p className="text-gray-400 text-xs mb-1">Max Amount</p>
              <p className="text-white font-semibold text-lg">${data.maxAmount?.toLocaleString()}</p>
            </div>
          </div>

          {/* Timestamps */}
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Clock className="w-4 h-4 text-gray-500" />
              <span className="text-gray-400">First transaction:</span>
              <span className="text-white">{data.firstTransactionAt ? new Date(data.firstTransactionAt).toLocaleString() : "—"}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Clock className="w-4 h-4 text-gray-500" />
              <span className="text-gray-400">Last transaction:</span>
              <span className="text-white">{data.lastTransactionAt ? new Date(data.lastTransactionAt).toLocaleString() : "—"}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  const colors = {
    indigo: "bg-indigo-500/10 text-indigo-400",
    green: "bg-green-500/10 text-green-400",
    yellow: "bg-yellow-500/10 text-yellow-400",
    purple: "bg-purple-500/10 text-purple-400",
  };
  return (
    <div className="bg-gray-800 border border-gray-700 rounded-xl p-4">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-3 ${colors[color]}`}>
        <Icon className="w-4 h-4" />
      </div>
      <p className="text-gray-400 text-xs mb-1">{label}</p>
      <p className="text-white font-semibold">{value}</p>
    </div>
  );
}

function ScoreBar({ label, value, color }) {
  const pct = Math.round((value || 0) * 100);
  const barColor = color === "indigo" ? "bg-indigo-500" : "bg-green-500";
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-gray-400">{label}</span>
        <span className="text-white">{pct}%</span>
      </div>
      <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
        <div className={`h-full ${barColor} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
