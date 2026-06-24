import { useState } from "react";
import { Toaster } from "react-hot-toast";
import Navbar from "./components/Navbar";
import TransactionPage from "./pages/TransactionPage";
import SummaryPage from "./pages/SummaryPage";
import RankingPage from "./pages/RankingPage";

export default function App() {
  const [activeTab, setActiveTab] = useState("transaction");

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: "#1f2937", color: "#f9fafb", border: "1px solid #374151" },
        }}
      />
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {activeTab === "transaction" && <TransactionPage />}
        {activeTab === "summary" && <SummaryPage />}
        {activeTab === "ranking" && <RankingPage />}
      </main>
    </div>
  );
}
