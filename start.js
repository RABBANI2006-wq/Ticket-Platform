// Starts the MongoDB server when possible, otherwise the in-memory demo API.
let reason = "";
let mongoose;

try {
  await import("dotenv/config");
  const { MONGO_URI, JWT_SECRET } = process.env;
  if (!MONGO_URI || !JWT_SECRET) throw new Error("server/.env is missing MONGO_URI or JWT_SECRET");
  mongoose = (await import("mongoose")).default;
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 4000 });
  const { default: Event } = await import("./models/Event.js");
  if (!(await Event.countDocuments({ date: { $gte: new Date() } }))) {
    const { demoEvents } = await import("./lib/events.js");
    await Event.insertMany(demoEvents());
    console.log("No upcoming events found, so demo events were added.");
  }
  await import("./server.js");
} catch (err) {
  reason = err.message;
}

if (reason) {
  await mongoose?.disconnect().catch(() => {});
  console.warn(`\nMongoDB server not started: ${reason}`);
  console.warn("Running in DEMO MODE: the app works, but accounts and bookings reset on restart.\n");
  const { startDemo } = await import("./demo.js");
  startDemo();
}
