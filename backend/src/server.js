import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📋 API Endpoints:`);
    console.log(`   POST http://localhost:${PORT}/api/transaction`);
    console.log(`   GET  http://localhost:${PORT}/api/summary/:userId`);
    console.log(`   GET  http://localhost:${PORT}/api/ranking`);
  });
};

start();
