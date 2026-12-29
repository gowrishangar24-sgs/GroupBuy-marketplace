// ✅ LINE 1: dotenv loaded first so all process.env values are available
require("dotenv").config();
const dns = require("dns");
dns.setDefaultResultOrder("ipv4first");

const express = require("express");
const cors = require("cors");
const cron = require("node-cron");

const connectDB = require("./config/db");
const errorMiddleware = require("./middleware/errorMiddleware");

const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const dealRoutes = require("./routes/dealRoutes");
const orderRoutes = require("./routes/orderRoutes");
const wishlistRoutes = require("./routes/wishlistRoutes");
const cartRoutes = require("./routes/cartRoutes");
const sellerRoutes = require("./routes/sellerRoutes");
const adminRoutes = require("./routes/adminRoutes");

const Deal = require("./models/Deal");
const Product = require("./models/Product");
const Order = require("./models/Order");

// 1. INITIALIZE EXPRESS FIRST 
const app = express();

// 2. CONNECT TO DATABASE
connectDB();

// 3. DEFINE CORS PERMISSIONS POLICY
const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:5173", // standard Vite port
  "https://group-buy-marketplace.vercel.app"
];

// 4. MOUNT ADVANCED CORS MIDDLEWARE BEFORE ANY INCOMING ROUTE REQUESTS
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // Check if the request comes from localhost or any Vercel domain variant
    const isLocalhost = origin.startsWith("http://localhost");
    const isVercelSubdomain = origin.endsWith(".vercel.app");
    const isExplicitlyAllowed = allowedOrigins.includes(origin);
    
    if (isLocalhost || isVercelSubdomain || isExplicitlyAllowed) {
      return callback(null, true);
    }
    
    // ✅ Deny gracefully instead of throwing — avoids unhandled runtime crash loops
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

// 5. PARSE REQUEST BODIES (Configured for Base64 image payloads up to 10MB)
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));

// ── SURFACES CRASHES IN RENDER LOGS INSTEAD OF SILENT PROCESS DEATH ───────────
process.on("unhandledRejection", (reason) => {
  console.error("[UNHANDLED REJECTION]", reason);
});
process.on("uncaughtException", (err) => {
  console.error("[UNCAUGHT EXCEPTION]", err);
});

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({ message: "GroupBuy API Running" });
});

// ── Routes ────────────────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/deals", dealRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/seller", sellerRoutes);
app.use("/api/admin", adminRoutes);

// ── Centralized error handler (must be last middleware) ───────────────────────
app.use(errorMiddleware);

// ─────────────────────────────────────────────────────────────────────────────
// AUTOMATED DEAL RESOLUTION — CRON JOB
// ─────────────────────────────────────────────────────────────────────────────
cron.schedule("* * * * *", async () => {
  try {
    const now = new Date();

    // Fetch all active deals whose deadline has passed
    const expiredDeals = await Deal.find({
      status: "active",
      deadline: { $lte: now },
    });

    if (expiredDeals.length === 0) return;

    console.log(
      `[CRON] ${new Date().toISOString()} — resolving ${expiredDeals.length} expired deal(s)`
    );

    for (const deal of expiredDeals) {
      const activeOrderCount = await Order.countDocuments({
        deal: deal._id,
        status: { $in: ["pledged", "ready_to_confirm"] },
      });
      const activePoolSize = Math.min(deal.joinedUsers, activeOrderCount);

      if (activePoolSize >= deal.targetMembers) {
        // ── Pool met its target: mark completed ──────────────────
        deal.status = "completed";
        await deal.save();
        console.log(`[CRON] Deal "${deal.title}" (${deal._id}) → completed`);
      } else {
        // ── Pool did NOT meet target: cancel + restore stock ─────
        deal.status = "cancelled";
        await deal.save();
        console.log(`[CRON] Deal "${deal.title}" (${deal._id}) → cancelled`);

        // Restore unreserved stock to the linked product (if any)
        if (deal.product) {
          const unfilledSlots = deal.targetMembers - deal.joinedUsers;
          const updatedProduct = await Product.findByIdAndUpdate(
            deal.product,
            { $inc: { stock: unfilledSlots } },
            { new: true }
          );
          if (updatedProduct) {
            console.log(
              `[CRON] Restored ${unfilledSlots} unit(s) to product "${updatedProduct.title}" (${deal.product})`
            );
          }
        }
      }
    }
  } catch (err) {
    // Never let a cron error crash the server process
    console.error("[CRON] Deal resolution error:", err.message);
  }
});

console.log("[CRON] Deal resolution scheduler registered (runs every minute)");

// ─────────────────────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});