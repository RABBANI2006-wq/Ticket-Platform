// Demo mode: same API routes using only built-in Node modules and in-memory data.
// Used when the MongoDB server cannot start. Data is lost when this process stops.
import http from "node:http";
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { demoEvents } from "./lib/events.js";
import { validateSeats, totalPrice } from "./lib/seats.js";
import { reply } from "./lib/chatbot.js";

const events = demoEvents().map((e) => ({ ...e, _id: randomUUID(), bookedSeats: [] }));
const users = new Map();
const sessions = new Map();
const bookings = [];

const fail = (status, message) => Object.assign(new Error(message), { status });
const hash = (password, salt) => scryptSync(password, salt, 32);
const session = (user) => {
  const token = randomBytes(24).toString("hex");
  sessions.set(token, user.email);
  return { token, user: { name: user.name, email: user.email } };
};
const upcoming = () => events.filter((e) => e.date >= new Date()).sort((a, b) => a.date - b.date);
const withEvent = (b) => {
  const { bookedSeats, ...event } = events.find((e) => e._id === b.eventId);
  return { ...b, event };
};

async function readBody(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 20000) throw fail(413, "Request is too large.");
  }
  try {
    return JSON.parse(raw || "{}") ?? {};
  } catch {
    throw fail(400, "Invalid JSON.");
  }
}

async function handle(req) {
  const { pathname } = new URL(req.url, "http://localhost");
  const route = `${req.method} ${pathname}`;
  const body = req.method === "GET" ? {} : await readBody(req);
  const userId = () => {
    const email = sessions.get(req.headers.authorization?.replace("Bearer ", ""));
    if (!email) throw fail(401, "Please log in again.");
    return email;
  };

  if (route === "GET /api/health") return [200, { ok: true, mode: "demo" }];
  if (route === "GET /api/events") return [200, upcoming()];
  if (req.method === "GET" && pathname.startsWith("/api/events/")) {
    const event = events.find((e) => pathname === `/api/events/${e._id}`);
    if (!event) throw fail(404, "Event not found.");
    return [200, event];
  }
  if (route === "POST /api/chat")
    return [200, { reply: reply(String(body.message || "").slice(0, 300), upcoming()) }];

  if (route === "POST /api/auth/register") {
    const { name, email, password } = body;
    if (![name, email, password].every((v) => typeof v === "string" && v.trim()))
      throw fail(400, "Name, email and password are required.");
    if (password.length < 6) throw fail(400, "Password needs at least 6 characters.");
    const key = email.toLowerCase().trim();
    if (users.has(key)) throw fail(409, "That email is already registered.");
    const salt = randomBytes(16);
    const user = { name: name.trim(), email: key, salt, hash: hash(password, salt) };
    users.set(key, user);
    return [201, session(user)];
  }
  if (route === "POST /api/auth/login") {
    const user = users.get(String(body.email || "").toLowerCase().trim());
    if (!user || !timingSafeEqual(user.hash, hash(String(body.password || ""), user.salt)))
      throw fail(401, "Wrong email or password. In demo mode, sign up again after a server restart.");
    return [200, session(user)];
  }

  if (route === "POST /api/bookings") {
    const owner = userId();
    const problem = validateSeats(body.seats);
    if (problem) throw fail(400, problem);
    const event = upcoming().find((e) => e._id === body.eventId);
    if (!event || body.seats.some((s) => event.bookedSeats.includes(s)))
      throw fail(409, "Those seats are no longer available. Pick different ones.");
    event.bookedSeats.push(...body.seats);
    const booking = {
      _id: randomUUID(), owner, eventId: event._id, seats: body.seats,
      total: totalPrice(body.seats, event.price),
      code: "TKT-" + randomBytes(4).toString("hex").toUpperCase(),
      status: "confirmed",
    };
    bookings.unshift(booking);
    return [201, booking];
  }
  if (route === "GET /api/bookings/mine") {
    const owner = userId();
    return [200, bookings.filter((b) => b.owner === owner).map(withEvent)];
  }
  const cancel = pathname.match(/^\/api\/bookings\/([^/]+)\/cancel$/);
  if (req.method === "PATCH" && cancel) {
    const owner = userId();
    const booking = bookings.find((b) => b._id === cancel[1] && b.owner === owner && b.status === "confirmed");
    if (!booking) throw fail(404, "No active booking found.");
    booking.status = "cancelled";
    const event = events.find((e) => e._id === booking.eventId);
    event.bookedSeats = event.bookedSeats.filter((s) => !booking.seats.includes(s));
    return [200, booking];
  }
  throw fail(404, "Route not found.");
}

export function startDemo(port = process.env.PORT || 5000) {
  const server = http.createServer(async (req, res) => {
    let status, data;
    try {
      [status, data] = await handle(req);
    } catch (err) {
      status = err.status || 500;
      data = { message: err.status ? err.message : "Something went wrong on the server." };
      if (!err.status) console.error(err);
    }
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  });
  server.on("error", (err) => {
    console.error(err.code === "EADDRINUSE" ? `Port ${port} is already in use. Close the other server first.` : err.message);
    process.exit(1);
  });
  server.listen(port, () => console.log(`API running on http://localhost:${port} (DEMO MODE)`));
  return server;
}
