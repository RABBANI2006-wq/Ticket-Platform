# Frontrow: Ticket Booking Platform (MERN)

Event ticket booking with a 3D UI and a built-in chat assistant.

## Features
- 3D rotating event carousel, tilt cards, perspective seat map, flipping tickets
- Search and category filters
- Register / log in (bcrypt + JWT)
- Seat booking with double-booking protection (atomic MongoDB update)
- My Tickets with cancellation
- Rule-based chatbot that answers from the event database (no API key)

The 3D effects use CSS 3D transforms, not Three.js/WebGL.
Checkout is simulated: no payment gateway is connected.

## Run it
Needs Node 18+. Open a terminal in this folder:

    npm run install:all
    npm start              # starts API and website; open http://localhost:5173

**Demo mode:** without MongoDB or `server/.env`, the API still runs using in-memory data.
Accounts and bookings reset when it restarts. The terminal says "DEMO MODE".

**Full MERN mode (MongoDB):** copy `server/.env.example` to `server/.env`, set `JWT_SECRET`
(and `MONGO_URI` for Atlas), then run `npm start` again.

Check the API: http://localhost:5000/api/health

Tests for seat rules and chatbot: `cd server && npm test`

## API
| Method | Route | Auth |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | no |
| GET | /api/events, /api/events/:id | no |
| POST | /api/bookings | yes |
| GET | /api/bookings/mine | yes |
| PATCH | /api/bookings/:id/cancel | yes |
| POST | /api/chat | no |

## Structure
    server/  models, controllers, routes, middleware, lib (seat rules, chatbot)
    client/  React + Vite: pages, components, styles.css

## "Cannot reach the server"
Stop everything (Ctrl+C), run `npm start`, wait for "API running", then refresh.
If port 5000 is busy, close the other server first (for example the old `npm run server`).
