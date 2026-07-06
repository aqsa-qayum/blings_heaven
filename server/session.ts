import session from "express-session";
import createMemoryStore from "memorystore";

const MemoryStore = createMemoryStore(session);

const SESSION_SECRET = process.env.SESSION_SECRET || "dev-secret-change-in-production";
const isProduction = process.env.NODE_ENV === "production";

if (!process.env.SESSION_SECRET && isProduction) {
  console.warn("WARNING: SESSION_SECRET environment variable is not set in production!");
}

export const sessionMiddleware = session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: new MemoryStore({
    checkPeriod: 86400000, // prune expired entries every 24h
  }),
  cookie: {
    httpOnly: true,
    sameSite: isProduction ? "strict" : "lax", // Lax in dev for easier testing
    secure: isProduction, // Only require HTTPS in production
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
  },
  // Trust first proxy in production (for Nginx reverse proxy)
  proxy: isProduction,
});
