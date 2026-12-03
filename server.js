import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import api from "./routes/api.js";

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
  console.error("Missing MONGO_URI or JWT_SECRET. Copy .env.example to .env first.");
  process.exit(1);
}

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "20kb" }));
app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api", api);
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: "Something went wrong on the server." });
});

try {
  await connectDB();
  console.log("MongoDB connected.");
} catch (err) {
  console.error("Could not connect to MongoDB:", err.message);
  console.error("Start MongoDB, or put your MongoDB Atlas connection string in MONGO_URI in server/.env.");
  process.exit(1);
}
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`API running on http://localhost:${port}`));
