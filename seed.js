import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import Event from "./models/Event.js";
import Booking from "./models/Booking.js";
import { demoEvents } from "./lib/events.js";

await connectDB();
await Promise.all([Event.deleteMany({}), Booking.deleteMany({})]);
await Event.insertMany(demoEvents());
console.log("Seeded demo events (old events and bookings were cleared).");
await mongoose.disconnect();
