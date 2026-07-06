import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertProductSchema, insertCategorySchema, insertOrderSchema, insertReviewSchema, insertAdminUserSchema } from "@shared/schema";
import { LocalFileStorageService } from "./localFileStorage";
import { hashPassword, verifyPassword, requireAuth } from "./auth";
import { sendBankTransferNotification, sendOrderConfirmationEmail, sendNewOrderNotificationToAdmin, sendPasswordResetEmail } from "./email";
import crypto from "crypto";
import { createPaymentIntent, getPaymentIntentStatus } from "./stripe";
import { z } from "zod";
import multer from "multer";
import path from "path";
import express from "express";
import fs from "fs";

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Always use server-side uploads folder - works for both development and VPS
  const uploadsPath = path.join(process.cwd(), "uploads");
  
  // Ensure uploads directory exists
  if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(uploadsPath, { recursive: true });
  }
  
  app.use("/uploads", express.static(uploadsPath));

  // Authentication Routes
  const loginSchema = z.object({
    username: z.string().min(1),
    password: z.string().min(1),
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = loginSchema.parse(req.body);
      
      const user = await storage.getAdminUserByUsername(username);
      if (!user || !user.isActive) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const isValid = await verifyPassword(password, user.password);
      if (!isValid) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      req.session.adminUserId = user.id;
      req.session.adminUsername = user.username;

      res.json({ 
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      });
    } catch (error) {
      console.error("Error during login:", error);
      res.status(400).json({ error: "Invalid request" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: "Failed to logout" });
      }
      res.clearCookie("connect.sid");
      res.json({ success: true });
    });
  });

  app.get("/api/auth/me", (req, res) => {
    if (req.session.adminUserId) {
      res.json({ 
        user: {
          id: req.session.adminUserId,
          username: req.session.adminUsername
        }
      });
    } else {
      res.status(401).json({ error: "Not authenticated" });
    }
  });

  // Setup endpoint - creates first admin user if none exists
  app.post("/api/auth/setup", async (req, res) => {
    try {
      console.log("Setup request body:", req.body);
      
      const count = await storage.getAdminUserCount();
      console.log("Admin user count:", count);
      
      if (count > 0) {
        return res.status(403).json({ error: "Setup already completed" });
      }

      const userData = insertAdminUserSchema.parse(req.body);
      console.log("Parsed user data:", { username: userData.username, email: userData.email });
      
      const hashedPassword = await hashPassword(userData.password);
      console.log("Password hashed successfully");
      
      const user = await storage.createAdminUser({
        ...userData,
        password: hashedPassword,
      });
      console.log("Admin user created:", user.id);

      res.json({ 
        success: true,
        user: {
          id: user.id,
          username: user.username,
          email: user.email
        }
      });
    } catch (error: any) {
      console.error("Error during setup - Full error:", error);
      console.error("Error name:", error?.name);
      console.error("Error message:", error?.message);
      console.error("Error stack:", error?.stack);
      
      // Handle Zod validation errors
      if (error?.name === 'ZodError') {
        const issues = error.errors?.map((e: any) => `${e.path.join('.')}: ${e.message}`).join(', ');
        return res.status(400).json({ error: `Validation error: ${issues}` });
      }
      
      const errorMessage = error instanceof Error ? error.message : "Invalid request";
      res.status(400).json({ error: errorMessage });
    }
  });

  app.get("/api/auth/check-setup", async (req, res) => {
    try {
      const count = await storage.getAdminUserCount();
      res.json({ setupRequired: count === 0 });
    } catch (error) {
      console.error("Error checking setup:", error);
      res.status(500).json({ error: "Failed to check setup status" });
    }
  });

  // Password Reset - Request Reset
  const requestResetSchema = z.object({
    email: z.string().email(),
  });

  app.post("/api/auth/forgot-password", async (req, res) => {
    try {
      // console.log("[Password Reset] ====== FORGOT PASSWORD START ======");
      // console.log("[Password Reset] Request body:", req.body);
      
      const { email } = requestResetSchema.parse(req.body);
      // console.log("[Password Reset] Email parsed:", email);
      
      // Always return success to prevent user enumeration
      const user = await storage.getAdminUserByEmail(email);
      // console.log("[Password Reset] User found:", user ? { id: user.id, username: user.username, email: user.email } : "NOT FOUND");
      
      if (user) {
        // Generate secure token
        const token = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
        
        // console.log("[Password Reset] Token generated (first 10 chars):", token.substring(0, 10) + "...");
        // console.log("[Password Reset] Token hash (first 10 chars):", tokenHash.substring(0, 10) + "...");
        // console.log("[Password Reset] Expires at:", expiresAt);
        
        // Store hashed token
        // console.log("[Password Reset] Saving token to database...");
        try {
          await storage.createPasswordResetToken(user.id, tokenHash, expiresAt);
          // console.log("[Password Reset] Token saved to database successfully!");
        } catch (dbError: any) {
          console.error("[Password Reset] ERROR saving token to database:", dbError?.message);
          // console.error("[Password Reset] Full DB error:", dbError);
        }
        
        // Build reset link - use the request origin or fallback
        const origin = req.headers.origin || `${req.protocol}://${req.get('host')}`;
        const resetLink = `${origin}/admin/reset-password?token=${token}`;
        console.log("[Password Reset] Reset link:", resetLink);
        
        // Send email
        await sendPasswordResetEmail(email, resetLink, user.username);
        
        // Note: Cleanup moved to avoid timezone issues deleting fresh tokens
        // Cleanup will happen on next server restart or can be called separately
      }
      
      console.log("[Password Reset] ====== FORGOT PASSWORD END ======");
      // Always return success (security: don't reveal if email exists)
      res.json({ message: "If an account with that email exists, a reset link has been sent." });
    } catch (error: any) {
      console.error("[Password Reset] ERROR:", error?.message);
      // console.error("[Password Reset] Full error:", error);
      res.status(400).json({ error: "Invalid request" });
    }
  });

  // Password Reset - Verify Token
  app.post("/api/auth/verify-reset-token", async (req, res) => {
    try {
      // console.log("[Token Verify] ====== VERIFY TOKEN START ======");
      const { token } = req.body;
      // console.log("[Token Verify] Token received (first 10 chars):", token?.substring(0, 10) + "...");
      
      if (!token || typeof token !== 'string') {
        // console.log("[Token Verify] Invalid token format");
        return res.status(400).json({ valid: false });
      }
      
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      // console.log("[Token Verify] Token hash (first 10 chars):", tokenHash.substring(0, 10) + "...");
      
      const validToken = await storage.getValidPasswordResetToken(tokenHash);
      // console.log("[Token Verify] Token found in DB:", validToken ? "YES" : "NO");
      if (validToken) {
        console.log("[Token Verify] Token details:", validToken);
      }
      // cons÷ole.log("[Token Verify] ====== VERIFY TOKEN END ======");
      
      res.json({ valid: !!validToken });
    } catch (error: any) {
      console.error("[Token Verify] Error:", error?.message);
      console.error("[Token Verify] Full error:", error);
      res.status(400).json({ valid: false });
    }
  });

  // Password Reset - Set New Password
  const resetPasswordSchema = z.object({
    token: z.string().min(1),
    password: z.string().min(8, "Password must be at least 8 characters"),
  });

  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const { token, password } = resetPasswordSchema.parse(req.body);
      
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const validToken = await storage.getValidPasswordResetToken(tokenHash);
      
      if (!validToken) {
        return res.status(400).json({ error: "Invalid or expired reset link" });
      }
      
      // Hash new password and update user
      const hashedPassword = await hashPassword(password);
      await storage.updateAdminPassword(validToken.adminUserId, hashedPassword);
      
      // Mark token as used
      await storage.markTokenAsUsed(validToken.id);
      
      // Destroy any existing sessions for this user (security measure)
      // Note: This is a simplified approach; in production, you'd want session store that supports this
      
      res.json({ message: "Password reset successfully. You can now log in with your new password." });
    } catch (error: any) {
      console.error("Error resetting password:", error);
      
      if (error?.name === 'ZodError') {
        const issues = error.errors?.map((e: any) => `${e.path.join('.')}: ${e.message}`).join(', ');
        return res.status(400).json({ error: issues });
      }
      
      res.status(400).json({ error: "Failed to reset password" });
    }
  });

  // Serve files from uploads folder (legacy route for backwards compatibility)
  app.get("/public-objects/:filePath(*)", async (req, res) => {
    const filePath = req.params.filePath;
    
    // Sanitize the file path - remove any path traversal attempts
    const sanitizedPath = path.basename(filePath);
    if (sanitizedPath !== filePath || filePath.includes('..') || filePath.includes('~')) {
      return res.status(400).json({ error: "Invalid file path" });
    }
    
    const localPath = path.resolve(uploadsPath, sanitizedPath);
    
    // Ensure the resolved path is within the uploads directory
    if (!localPath.startsWith(path.resolve(uploadsPath))) {
      return res.status(400).json({ error: "Invalid file path" });
    }
    
    if (fs.existsSync(localPath)) {
      return res.sendFile(localPath);
    }
    return res.status(404).json({ error: "File not found" });
  });

  app.post("/api/upload", requireAuth, upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedMimeTypes.includes(req.file.mimetype)) {
        return res.status(400).json({ error: "Invalid file type. Only images are allowed." });
      }

      const maxSize = 10 * 1024 * 1024;
      if (req.file.size > maxSize) {
        return res.status(400).json({ error: "File too large. Maximum size is 10MB." });
      }

      // Use local file storage instead of cloud storage
      const localFileStorage = new LocalFileStorageService();
      const url = await localFileStorage.uploadFile(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );

      res.json({ url });
    } catch (error) {
      console.error("Error uploading file:", error);
      res.status(500).json({ error: "Failed to upload file" });
    }
  });

  // Public upload endpoint for payment receipts (no auth required)
  app.post("/api/upload/receipt", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedMimeTypes.includes(req.file.mimetype)) {
        return res.status(400).json({ error: "Invalid file type. Only images are allowed." });
      }

      const maxSize = 5 * 1024 * 1024; // 5MB limit for receipts
      if (req.file.size > maxSize) {
        return res.status(400).json({ error: "File too large. Maximum size is 5MB." });
      }

      const localFileStorage = new LocalFileStorageService();
      const url = await localFileStorage.uploadFile(
        req.file.buffer,
        `receipt_${Date.now()}_${req.file.originalname}`,
        req.file.mimetype
      );

      res.json({ url });
    } catch (error) {
      console.error("Error uploading receipt:", error);
      res.status(500).json({ error: "Failed to upload receipt" });
    }
  });

  // Product Routes
  app.get("/api/products", async (req, res) => {
    try {
      const products = await storage.getProducts();
      res.json(products);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ error: "Failed to fetch products" });
    }
  });

  app.get("/api/products/featured", async (req, res) => {
    try {
      const products = await storage.getFeaturedProducts();
      res.json(products);
    } catch (error) {
      console.error("Error fetching featured products:", error);
      res.status(500).json({ error: "Failed to fetch featured products" });
    }
  });

  app.get("/api/products/slug/:slug", async (req, res) => {
    try {
      const product = await storage.getProductBySlug(req.params.slug);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error("Error fetching product:", error);
      res.status(500).json({ error: "Failed to fetch product" });
    }
  });

  app.get("/api/products/related/:categoryId", async (req, res) => {
    try {
      const products = await storage.getProductsByCategory(req.params.categoryId);
      res.json(products);
    } catch (error) {
      console.error("Error fetching related products:", error);
      res.status(500).json({ error: "Failed to fetch related products" });
    }
  });

  app.post("/api/products", requireAuth, async (req, res) => {
    try {
      const body = { ...req.body };
      
      // Ensure images is an array
      if (typeof body.images === 'string') {
        body.images = body.images.split(',').map((s: string) => s.trim()).filter(Boolean);
      }
      
      // Parse numeric fields
      if (typeof body.stock === 'string') {
        body.stock = parseInt(body.stock) || 0;
      }
      
      // Handle optional price fields - convert empty strings to null
      if (body.compareAtPrice === '' || body.compareAtPrice === undefined) {
        body.compareAtPrice = null;
      }
      
      const validated = insertProductSchema.parse(body);
      const product = await storage.createProduct(validated);
      res.status(201).json(product);
    } catch (error) {
      console.error("Error creating product:", error);
      res.status(400).json({ error: "Failed to create product" });
    }
  });

  app.put("/api/products/:id", requireAuth, async (req, res) => {
    try {
      const body = { ...req.body };
      
      // Ensure images is an array
      if (typeof body.images === 'string') {
        body.images = body.images.split(',').map((s: string) => s.trim()).filter(Boolean);
      }
      
      // Parse numeric fields
      if (typeof body.stock === 'string') {
        body.stock = parseInt(body.stock) || 0;
      }
      
      // Handle optional price fields - convert empty strings to null
      if (body.compareAtPrice === '' || body.compareAtPrice === undefined) {
        body.compareAtPrice = null;
      }
      
      const product = await storage.updateProduct(req.params.id, body);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error("Error updating product:", error);
      res.status(400).json({ error: "Failed to update product" });
    }
  });

  app.delete("/api/products/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteProduct(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting product:", error);
      res.status(500).json({ error: "Failed to delete product" });
    }
  });

  // Category Routes
  app.get("/api/categories", async (req, res) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  app.post("/api/categories", requireAuth, async (req, res) => {
    try {
      const body = { ...req.body };
      
      // Parse numeric fields
      if (typeof body.displayOrder === 'string') {
        body.displayOrder = parseInt(body.displayOrder) || 0;
      }
      
      const validated = insertCategorySchema.parse(body);
      const category = await storage.createCategory(validated);
      res.status(201).json(category);
    } catch (error) {
      console.error("Error creating category:", error);
      res.status(400).json({ error: "Failed to create category" });
    }
  });

  app.put("/api/categories/:id", requireAuth, async (req, res) => {
    try {
      const body = { ...req.body };
      
      // Parse numeric fields
      if (typeof body.displayOrder === 'string') {
        body.displayOrder = parseInt(body.displayOrder) || 0;
      }
      
      const category = await storage.updateCategory(req.params.id, body);
      if (!category) {
        return res.status(404).json({ error: "Category not found" });
      }
      res.json(category);
    } catch (error) {
      console.error("Error updating category:", error);
      res.status(400).json({ error: "Failed to update category" });
    }
  });

  app.delete("/api/categories/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteCategory(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting category:", error);
  
      if (error.message?.includes("Cannot delete category")) {
        return res.status(400).json({ error: error.message });
      }
  
      res.status(500).json({ error: "Failed to delete category" });
    }
  });

  // Order Routes
  app.get("/api/orders", async (req, res) => {
    try {
      const orders = await storage.getOrders();
      res.json(orders);
    } catch (error) {
      console.error("Error fetching orders:", error);
      res.status(500).json({ error: "Failed to fetch orders" });
    }
  });

  app.get("/api/orders/track/:email", async (req, res) => {
    try {
      const orders = await storage.getOrdersByEmail(req.params.email);
      res.json(orders);
    } catch (error) {
      console.error("Error tracking orders:", error);
      res.status(500).json({ error: "Failed to track orders" });
    }
  });

  app.get("/api/orders/:id", async (req, res) => {
    try {
      const order = await storage.getOrderById(req.params.id);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      console.error("Error fetching order:", error);
      res.status(500).json({ error: "Failed to fetch order" });
    }
  });

  app.post("/api/orders", async (req, res) => {
    try {
      const validated = insertOrderSchema.parse(req.body);
      const order = await storage.createOrder(validated);
      
      // Get admin email from site settings
      const siteSettings = await storage.getSiteSettings();
      const adminEmail = siteSettings?.contactEmail || 'blingheaven66@gmail.com';
      
      // Send notification to admin for ALL orders
      sendNewOrderNotificationToAdmin(adminEmail, {
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        customerPhone: order.customerPhone,
        total: order.total,
        paymentMethod: order.paymentMethod,
        shippingAddress: order.shippingAddress,
        city: order.city,
        items: Array.isArray(order.items) ? order.items as any[] : [],
      }).catch(err => console.error('Failed to send admin notification:', err));
      
      // Send order confirmation to customer
      sendOrderConfirmationEmail(order.customerEmail, {
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        total: order.total,
        paymentMethod: order.paymentMethod,
        items: Array.isArray(order.items) ? order.items as any[] : [],
      }).catch(err => console.error('Failed to send order confirmation:', err));
      
      res.status(201).json(order);
    } catch (error) {
      console.error("Error creating order:", error);
      res.status(400).json({ error: "Failed to create order" });
    }
  });

  app.put("/api/orders/:id", requireAuth, async (req, res) => {
    try {
      const order = await storage.updateOrder(req.params.id, req.body);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      console.error("Error updating order:", error);
      res.status(400).json({ error: "Failed to update order" });
    }
  });

  // Stripe Payment Routes
  app.post("/api/stripe/create-payment-intent", async (req, res) => {
    try {
      const { amount, customerEmail, orderNumber } = req.body;
      
      if (!amount || !customerEmail || !orderNumber) {
        return res.status(400).json({ error: "Missing required fields: amount, customerEmail, orderNumber" });
      }

      const result = await createPaymentIntent({
        amount: parseFloat(amount),
        customerEmail,
        orderNumber,
      });

      if (!result) {
        return res.status(500).json({ error: "Failed to create payment intent. Stripe may not be configured." });
      }

      res.json(result);
    } catch (error) {
      console.error("Error creating payment intent:", error);
      res.status(500).json({ error: "Failed to create payment intent" });
    }
  });

  app.get("/api/stripe/payment-status/:paymentIntentId", async (req, res) => {
    try {
      const status = await getPaymentIntentStatus(req.params.paymentIntentId);
      if (!status) {
        return res.status(404).json({ error: "Payment intent not found" });
      }
      res.json({ status });
    } catch (error) {
      console.error("Error getting payment status:", error);
      res.status(500).json({ error: "Failed to get payment status" });
    }
  });

  app.get("/api/stripe/config", (req, res) => {
    const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY;
    if (!publishableKey) {
      return res.status(500).json({ error: "Stripe is not configured" });
    }
    res.json({ publishableKey });
  });

  // Site Settings Routes
  app.get("/api/site-settings", async (req, res) => {
    try {
      const settings = await storage.getSiteSettings();
      res.json(settings || {
        siteName: "Blings Heaven",
        carouselImages: [],
      });
    } catch (error) {
      console.error("Error fetching site settings:", error);
      res.status(500).json({ error: "Failed to fetch site settings" });
    }
  });

  app.put("/api/site-settings", requireAuth, async (req, res) => {
    try {
      const body = { ...req.body };
      
      // Parse carousel images if it's a string
      if (typeof body.carouselImages === 'string') {
        try {
          body.carouselImages = JSON.parse(body.carouselImages);
        } catch (e) {
          body.carouselImages = [];
        }
      }
      
      const settings = await storage.updateSiteSettings(body);
      res.json(settings);
    } catch (error) {
      console.error("Error updating site settings:", error);
      res.status(400).json({ error: "Failed to update site settings" });
    }
  });

  // Review Routes
  app.get("/api/reviews/product/:productId", async (req, res) => {
    try {
      const reviews = await storage.getApprovedReviewsByProduct(req.params.productId);
      res.json(reviews);
    } catch (error) {
      console.error("Error fetching product reviews:", error);
      res.status(500).json({ error: "Failed to fetch product reviews" });
    }
  });

  app.get("/api/reviews/pending", async (req, res) => {
    try {
      const reviews = await storage.getPendingReviews();
      res.json(reviews);
    } catch (error) {
      console.error("Error fetching pending reviews:", error);
      res.status(500).json({ error: "Failed to fetch pending reviews" });
    }
  });

  app.post("/api/reviews", async (req, res) => {
    try {
      const validated = insertReviewSchema.parse(req.body);
      const review = await storage.createReview(validated);
      res.status(201).json(review);
    } catch (error) {
      console.error("Error creating review:", error);
      res.status(400).json({ error: "Failed to create review" });
    }
  });

  app.put("/api/reviews/:id/approve", requireAuth, async (req, res) => {
    try {
      const review = await storage.approveReview(req.params.id);
      if (!review) {
        return res.status(404).json({ error: "Review not found" });
      }
      res.json(review);
    } catch (error) {
      console.error("Error approving review:", error);
      res.status(500).json({ error: "Failed to approve review" });
    }
  });

  app.delete("/api/reviews/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteReview(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting review:", error);
      res.status(500).json({ error: "Failed to delete review" });
    }
  });

  app.get("/api/reviews/rating/:productId", async (req, res) => {
    try {
      const rating = await storage.getAverageRating(req.params.productId);
      res.json({ rating, average: rating });
    } catch (error) {
      console.error("Error fetching product rating:", error);
      res.status(500).json({ error: "Failed to fetch product rating" });
    }
  });

  // Analytics Routes
  app.get("/api/analytics", async (req, res) => {
    try {
      let dateFrom: Date | undefined;
      let dateTo: Date | undefined;

      if (req.query.dateFrom) {
        dateFrom = new Date(req.query.dateFrom as string);
      }
      if (req.query.dateTo) {
        dateTo = new Date(req.query.dateTo as string);
      }

      const analytics = await storage.getAnalytics(dateFrom, dateTo);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ error: "Failed to fetch analytics" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
