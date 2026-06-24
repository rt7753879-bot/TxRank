# TxRank — Transaction Ranking Service

A full-stack MERN application demonstrating robust API design, idempotency, concurrency safety, and fair multi-factor ranking.

---

## Tech Stack

| Layer     | Technology                                      |
|-----------|-------------------------------------------------|
| Backend   | Node.js + Express.js                            |
| Database  | MongoDB + Mongoose                              |
| Validation| Zod                                             |
| Frontend  | React + Vite + TailwindCSS + Recharts           |
| Security  | Helmet, express-rate-limit, per-user lock manager |

---

## Project Structure

```
project/
├── backend/
│   ├── src/
│   │   ├── config/db.js          # MongoDB connection
│   │   ├── controllers/          # Business logic
│   │   ├── middleware/           # Error handler
│   │   ├── models/               # Mongoose schemas
│   │   │   ├── Transaction.js    # Individual transactions
│   │   │   └── UserSummary.js    # Pre-aggregated user stats
│   │   ├── routes/index.js       # Route definitions
│   │   ├── utils/
│   │   │   ├── lockManager.js    # Per-user async mutex
│   │   │   ├── ranking.js        # Multi-factor ranking algo
│   │   │   └── validators.js     # Zod schemas
│   │   ├── app.js                # Express app config
│   │   └── server.js             # Entry point
│   └── .env
└── frontend/
    └── src/
        ├── components/Navbar.jsx
        ├── pages/
        │   ├── TransactionPage.jsx
        │   ├── SummaryPage.jsx
        │   └── RankingPage.jsx
        └── services/api.js
```

---

## How to Run

### Prerequisites
- Node.js 18+
- MongoDB running locally on port 27017

### Backend

```bash
cd backend
cp .env.example .env       # Edit MONGO_URI if needed
npm install
npm run dev                # Starts on http://localhost:5000
```

### Frontend

```bash
cd frontend
npm install
npm run dev                # Starts on http://localhost:5173
```

---

## API Reference

### POST /api/transaction

Submit a financial transaction.

**Request Body:**
```json
{
  "userId": "alice_123",
  "amount": 250.00,
  "currency": "USD",
  "idempotencyKey": "unique-key-abc123",
  "description": "Monthly subscription"
}
```

**Validation Rules:**
- `userId`: alphanumeric + `_` `-`, max 64 chars
- `amount`: positive number, max 1,000,000
- `currency`: 3-letter ISO code (e.g. USD, INR, EUR)
- `idempotencyKey`: min 8 chars, no spaces

**Success Response (201):**
```json
{
  "success": true,
  "duplicate": false,
  "message": "Transaction recorded successfully.",
  "data": { "transactionId": "tx_abc...", "userId": "alice_123", ... }
}
```

**Duplicate Response (200):**
```json
{
  "success": true,
  "duplicate": true,
  "message": "Duplicate request — original transaction returned.",
  "data": { ... }
}
```

---

### GET /api/summary/:userId

Returns aggregated statistics for a user.

**Response:**
```json
{
  "success": true,
  "data": {
    "userId": "alice_123",
    "totalTransactions": 15,
    "totalAmount": 3750.00,
    "averageAmount": 250.00,
    "maxAmount": 1000.00,
    "minAmount": 50.00,
    "currenciesUsed": ["USD", "EUR"],
    "firstTransactionAt": "2024-01-01T00:00:00Z",
    "lastTransactionAt": "2024-06-01T12:00:00Z",
    "rankingScore": 0.7823,
    "consistencyScore": 0.9100,
    "recencyScore": 0.8500
  }
}
```

---

### GET /api/ranking?limit=20

Returns multi-factor ranked list of all users.

**Response:**
```json
{
  "success": true,
  "data": {
    "generatedAt": "2024-06-24T10:00:00Z",
    "totalUsers": 42,
    "scoringWeights": { "volume": "40%", "frequency": "30%", "consistency": "20%", "recency": "10%" },
    "rankings": [
      {
        "rank": 1,
        "userId": "alice_123",
        "totalAmount": 5000,
        "totalTransactions": 20,
        "averageAmount": 250,
        "consistencyScore": 0.92,
        "recencyScore": 0.95,
        "rankingScore": 0.89
      }
    ]
  }
}
```

---

## How Ranking is Calculated

The ranking uses a **weighted composite score** across 4 dimensions, all normalized to [0, 1]:

| Factor | Weight | Description |
|--------|--------|-------------|
| **Volume** | 40% | Normalized total transaction amount |
| **Frequency** | 30% | Normalized transaction count |
| **Consistency** | 20% | Inverse coefficient of variation — rewards steady, predictable amounts |
| **Recency** | 10% | Exponential decay (half-life: 30 days) from last transaction |

**Why this is fair:**
- A single huge transaction won't dominate — it scores on volume but misses frequency, consistency, and recency
- A user doing 50 small consistent daily transactions will rank higher than one doing 1 massive transaction
- Recency prevents "ghost" users from holding top spots indefinitely

**Consistency formula:**
```
CV = stdDev / mean
consistencyScore = max(0, 1 - CV/2)
```
Low coefficient of variation → more consistent → higher score.

**Recency formula:**
```
recencyScore = 0.5 ^ (daysSinceLastTx / 30)
```
Activity decays to 50% score after 30 days of inactivity.

---

## How Duplicate Requests are Prevented

Three layers of protection:

1. **Zod Validation** — rejects malformed requests before hitting DB
2. **Per-User In-Memory Lock (`lockManager.js`)** — queues concurrent requests for the same userId, ensuring only one writes at a time
3. **MongoDB Unique Index on `idempotencyKey`** — DB-level hard guarantee; even if two requests bypass the lock, the second will get a `11000 DuplicateKey` error which is caught and returned as the original result

**Flow:**
```
Request arrives
  → Validate with Zod
  → Acquire user lock (queue if busy)
  → Check idempotencyKey in DB
  → If exists: return original result (no write)
  → If new: check rate limit → write TX → update summary atomically
  → Release lock
```

---

## How Concurrency is Handled

- **Per-user async mutex** (`lockManager.js`): uses a Promise chain to serialize writes per userId. Two simultaneous requests for `alice` queue behind each other — no race condition.
- **MongoDB atomic operators** (`$inc`, `$max`, `$min`, `$addToSet`): UserSummary updates are atomic at the DB level, safe even if the process-level lock is somehow bypassed.
- **Denormalized UserSummary**: instead of scanning all transactions on every read, we maintain a pre-aggregated document updated atomically on each transaction. This means rankings and summaries are always consistent and fast.

---

## Assumptions / Mock Data

- MongoDB is running locally. For production, use MongoDB Atlas and set `MONGO_URI` in `.env`.
- Currency amounts are stored as-is (no real FX conversion). Mixed-currency totals are summed numerically.
- `minAmount` is initialized to `Infinity` in MongoDB; the frontend displays it as `0` if no transactions exist.
- Rate limit: 100 transactions per user per 60 seconds (configurable in controller).

---

## Deployment

**Backend (e.g. Railway / Render):**
1. Set env vars: `MONGO_URI`, `PORT`, `FRONTEND_URL`
2. `npm start`

**Frontend (e.g. Vercel / Netlify):**
1. Set `VITE_API_URL=https://your-backend-url/api`
2. `npm run build` → deploy `dist/`
