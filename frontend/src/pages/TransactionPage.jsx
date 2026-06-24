import { useState } from "react";
import { v4 as uuidv4 } from "uuid";
import toast from "react-hot-toast";
import { postTransaction } from "../services/api";
import {
  Zap, RefreshCw, CheckCircle2, AlertCircle, Copy, Info
} from "lucide-react";

const CURRENCIES = ["USD", "EUR", "GBP", "INR", "JPY", "AUD", "CAD"];

export default function TransactionPage() {
  const [form, setForm] = useState({
    userId: "",
    amount: "",
    currency: "USD",
    idempotencyKey: uuidv4(),
    description: "",
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const regenerateKey = () => {
    setForm((prev) => ({ ...prev, idempotencyKey: uuidv4() }));
  };

  const copyKey = () => {
    navigator.clipboard.writeText(form.idempotencyKey);
    toast.success("Idempotency key copied!");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.userId.trim()) return toast.error("User ID is required");
    const amt = parseFloat(form.amount);
    if (isNaN(amt) || amt <= 0) return toast.error("Enter a valid positive amount");

    setLoading(true);
    setResult(null);
    try {
      const res = await postTransaction({
        ...form,
        amount: amt,
      });
      setResult(res);
      if (res.duplicate) {
        toast("Duplicate request detected — original returned", { icon: "⚠️" });
      } else {
        toast.success("Transaction recorded!");
      }
    } catch (err) {
      toast.error(err.message);
      setResult({ error: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Zap className="w-6 h-6 text-indigo-400" />
          New Transaction
        </h1>
        <p className="text-gray-400 mt-1 text-sm">
          Submit a financial transaction. Duplicate idempotency keys are safely handled.
        </p>
      </div>

      {/* Info banner */}
      <div className="bg-indigo-950 border border-indigo-800 rounded-xl p-4 mb-6 flex gap-3">
        <Info className="w-5 h-5 text-indigo-400 flex-shrink-0 mt-0.5" />
        <p className="text-indigo-300 text-sm">
          Each transaction needs a unique <strong>Idempotency Key</strong>. Submitting the same key twice returns the original result — no duplicate processing.
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-gray-800 rounded-2xl p-6 border border-gray-700 space-y-5">
        {/* User ID */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">User ID <span className="text-red-400">*</span></label>
          <input
            name="userId"
            value={form.userId}
            onChange={handleChange}
            placeholder="e.g. alice_123"
            className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
          />
          <p className="text-xs text-gray-500 mt-1">Letters, digits, underscores, hyphens only</p>
        </div>

        {/* Amount + Currency */}
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Amount <span className="text-red-400">*</span></label>
            <input
              name="amount"
              type="number"
              value={form.amount}
              onChange={handleChange}
              placeholder="0.00"
              min="0.01"
              max="1000000"
              step="0.01"
              className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
            />
          </div>
          <div className="w-32">
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Currency</label>
            <select
              name="currency"
              value={form.currency}
              onChange={handleChange}
              className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
            >
              {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">Description <span className="text-gray-500">(optional)</span></label>
          <input
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="e.g. Monthly subscription payment"
            maxLength={256}
            className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
          />
        </div>

        {/* Idempotency Key */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">Idempotency Key <span className="text-red-400">*</span></label>
          <div className="flex gap-2">
            <input
              name="idempotencyKey"
              value={form.idempotencyKey}
              onChange={handleChange}
              className="flex-1 bg-gray-900 border border-gray-600 rounded-lg px-4 py-2.5 text-indigo-300 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
            />
            <button type="button" onClick={copyKey} className="p-2.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition" title="Copy key">
              <Copy className="w-4 h-4" />
            </button>
            <button type="button" onClick={regenerateKey} className="p-2.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition" title="Generate new key">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-1">Auto-generated UUID. Keep the same key to test duplicate prevention.</p>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20"
        >
          {loading ? (
            <><RefreshCw className="w-4 h-4 animate-spin" /> Processing...</>
          ) : (
            <><Zap className="w-4 h-4" /> Submit Transaction</>
          )}
        </button>
      </form>

      {/* Result */}
      {result && (
        <div className={`mt-6 rounded-2xl p-5 border ${result.error ? "bg-red-950 border-red-800" : result.duplicate ? "bg-yellow-950 border-yellow-800" : "bg-green-950 border-green-800"}`}>
          <div className="flex items-center gap-2 mb-3">
            {result.error ? (
              <><AlertCircle className="w-5 h-5 text-red-400" /><span className="font-semibold text-red-300">Error</span></>
            ) : result.duplicate ? (
              <><AlertCircle className="w-5 h-5 text-yellow-400" /><span className="font-semibold text-yellow-300">Duplicate Detected</span></>
            ) : (
              <><CheckCircle2 className="w-5 h-5 text-green-400" /><span className="font-semibold text-green-300">Success</span></>
            )}
          </div>

          {result.error ? (
            <p className="text-red-300 text-sm">{result.error}</p>
          ) : (
            <div className="space-y-2 text-sm">
              {result.duplicate && <p className="text-yellow-300 text-xs mb-2">{result.message}</p>}
              <div className="grid grid-cols-2 gap-2">
                <Field label="Transaction ID" value={result.data?.transactionId} mono />
                <Field label="User ID" value={result.data?.userId} />
                <Field label="Amount" value={`${result.data?.amount} ${result.data?.currency}`} />
                <Field label="Status" value={result.data?.status} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Field({ label, value, mono }) {
  return (
    <div className="bg-black/20 rounded-lg p-2.5">
      <p className="text-gray-500 text-xs mb-0.5">{label}</p>
      <p className={`text-white text-sm break-all ${mono ? "font-mono text-xs" : ""}`}>{value}</p>
    </div>
  );
}
