import { db } from "./db";
import { eq, desc, and, sql, lt } from "drizzle-orm";
import {
  products,
  categories,
  orders,
  siteSettings,
  reviews,
  adminUsers,
  passwordResetTokens,
  type Product,
  type InsertProduct,
  type Category,
  type InsertCategory,
  type Order,
  type InsertOrder,
  type SiteSettings,
  type InsertSiteSettings,
  type Review,
  type InsertReview,
  type AdminUser,
  type InsertAdminUser,
} from "@shared/schema";

export interface IStorage {
  // Products
  getProducts(): Promise<Product[]>;
  getProductById(id: string): Promise<Product | undefined>;
  getProductBySlug(slug: string): Promise<Product | undefined>;
  getFeaturedProducts(): Promise<Product[]>;
  getProductsByCategory(categoryId: string): Promise<Product[]>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, product: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: string): Promise<void>;

  // Categories
  getCategories(): Promise<Category[]>;
  getCategoryById(id: string): Promise<Category | undefined>;
  getCategoryBySlug(slug: string): Promise<Category | undefined>;
  createCategory(category: InsertCategory): Promise<Category>;
  updateCategory(id: string, category: Partial<InsertCategory>): Promise<Category | undefined>;
  deleteCategory(id: string): Promise<void>;

  // Orders
  getOrders(): Promise<Order[]>;
  getOrderById(id: string): Promise<Order | undefined>;
  getOrderByNumber(orderNumber: string): Promise<Order | undefined>;
  getOrdersByEmail(email: string): Promise<Order[]>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: string, order: Partial<InsertOrder>): Promise<Order | undefined>;

  // Site Settings
  getSiteSettings(): Promise<SiteSettings | undefined>;
  updateSiteSettings(settings: Partial<InsertSiteSettings>): Promise<SiteSettings>;

  // Reviews
  getReviews(): Promise<Review[]>;
  getApprovedReviewsByProduct(productId: string): Promise<Review[]>;
  getPendingReviews(): Promise<Review[]>;
  createReview(review: InsertReview): Promise<Review>;
  approveReview(id: string): Promise<Review | undefined>;
  deleteReview(id: string): Promise<void>;
  getAverageRating(productId: string): Promise<number>;

  // Analytics
  getAnalytics(dateFrom?: Date, dateTo?: Date): Promise<AnalyticsData>;

  // Admin Users
  getAdminUserByUsername(username: string): Promise<AdminUser | undefined>;
  getAdminUserByEmail(email: string): Promise<AdminUser | undefined>;
  createAdminUser(user: InsertAdminUser): Promise<AdminUser>;
  getAdminUserCount(): Promise<number>;
  updateAdminPassword(userId: string, hashedPassword: string): Promise<void>;

  // Password Reset Tokens
  createPasswordResetToken(adminUserId: string, tokenHash: string, expiresAt: Date): Promise<void>;
  getValidPasswordResetToken(tokenHash: string): Promise<{ id: string; adminUserId: string } | undefined>;
  markTokenAsUsed(tokenId: string): Promise<void>;
  cleanupExpiredTokens(): Promise<void>;
}

export interface ProductSalesData {
  productId: string;
  productName: string;
  quantitySold: number;
  revenue: string;
}

export interface CategorySalesData {
  categoryId: string | null;
  categoryName: string;
  totalOrders: number;
  revenue: string;
}

export interface AnalyticsData {
  totalRevenue: string;
  totalOrders: number;
  totalProducts: number;
  averageOrderValue: string;
  ordersByStatus: { status: string; count: number }[];
  recentOrders: Order[];
  topSellingProducts: ProductSalesData[];
  lowStockProducts: Product[];
  salesByCategory: CategorySalesData[];
  revenueTrend: { date: string; revenue: string }[];
}

export class DatabaseStorage implements IStorage {
  // Products
  async getProducts(): Promise<Product[]> {
    return db.select().from(products).orderBy(desc(products.createdAt));
  }

  async getProductById(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product || undefined;
  }

  async getProductBySlug(slug: string): Promise<Product | undefined> {
    const trimmedSlug = slug.trim();
    // Use SQL TRIM to match even if database has spaces
    const [product] = await db.select().from(products).where(eq(sql`TRIM(${products.slug})`, trimmedSlug));
    return product || undefined;
  }

  async getFeaturedProducts(): Promise<Product[]> {
    return db
      .select()
      .from(products)
      .where(and(eq(products.isFeatured, true), eq(products.isActive, true)))
      .orderBy(desc(products.createdAt));
  }

  async getProductsByCategory(categoryId: string): Promise<Product[]> {
    return db
      .select()
      .from(products)
      .where(and(eq(products.categoryId, categoryId), eq(products.isActive, true)))
      .orderBy(desc(products.createdAt));
  }

  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    // Trim slug to prevent lookup issues with spaces
    const cleanedProduct = {
      ...insertProduct,
      slug: insertProduct.slug?.trim(),
    };
    const [product] = await db.insert(products).values(cleanedProduct).returning();
    return product;
  }

  async updateProduct(id: string, productUpdate: Partial<InsertProduct>): Promise<Product | undefined> {
    // Trim slug if provided to prevent lookup issues with spaces
    const cleanedUpdate = {
      ...productUpdate,
      ...(productUpdate.slug && { slug: productUpdate.slug.trim() }),
      updatedAt: new Date(),
    };
    const [product] = await db
      .update(products)
      .set(cleanedUpdate)
      .where(eq(products.id, id))
      .returning();
    return product || undefined;
  }

  async deleteProduct(id: string): Promise<void> {
    await db.delete(products).where(eq(products.id, id));
  }

  // Categories
  async getCategories(): Promise<Category[]> {
    return db.select().from(categories).orderBy(categories.displayOrder);
  }

  async getCategoryById(id: string): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.id, id));
    return category || undefined;
  }

  async getCategoryBySlug(slug: string): Promise<Category | undefined> {
    const trimmedSlug = slug.trim();
    // Use SQL TRIM to match even if database has spaces
    const [category] = await db.select().from(categories).where(eq(sql`TRIM(${categories.slug})`, trimmedSlug));
    return category || undefined;
  }

  async createCategory(insertCategory: InsertCategory): Promise<Category> {
    // Trim slug to prevent lookup issues with spaces
    const cleanedCategory = {
      ...insertCategory,
      slug: insertCategory.slug?.trim(),
    };
    const [category] = await db.insert(categories).values(cleanedCategory).returning();
    return category;
  }

  async updateCategory(id: string, categoryUpdate: Partial<InsertCategory>): Promise<Category | undefined> {
    // Trim slug if provided to prevent lookup issues with spaces
    const cleanedUpdate = {
      ...categoryUpdate,
      ...(categoryUpdate.slug && { slug: categoryUpdate.slug.trim() }),
    };
    const [category] = await db
      .update(categories)
      .set(cleanedUpdate)
      .where(eq(categories.id, id))
      .returning();
    return category || undefined;
  }

  async deleteCategory(id: string): Promise<void> {
    const linkedProducts = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.categoryId, id))
    .limit(1); 

      if (linkedProducts.length > 0) {
        throw new Error(
          "Cannot delete category because products are assigned to it."
        );
      }
      await db.delete(categories).where(eq(categories.id, id));
  }

  // Orders
  async getOrders(): Promise<Order[]> {
    return db.select().from(orders).orderBy(desc(orders.createdAt));
  }

  async getOrderById(id: string): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order || undefined;
  }

  async getOrderByNumber(orderNumber: string): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber));
    return order || undefined;
  }

  async getOrdersByEmail(email: string): Promise<Order[]> {
    return db
      .select()
      .from(orders)
      .where(eq(orders.customerEmail, email))
      .orderBy(desc(orders.createdAt));
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const [order] = await db
      .insert(orders)
      .values({ ...insertOrder, orderNumber })
      .returning();
    return order;
  }

  async updateOrder(id: string, orderUpdate: Partial<InsertOrder>): Promise<Order | undefined> {
    const [order] = await db
      .update(orders)
      .set({ ...orderUpdate, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();
    return order || undefined;
  }

  // Site Settings
  async getSiteSettings(): Promise<SiteSettings | undefined> {
    const [settings] = await db.select().from(siteSettings).limit(1);
    return settings || undefined;
  }

  async updateSiteSettings(settingsUpdate: Partial<InsertSiteSettings>): Promise<SiteSettings> {
    const existing = await this.getSiteSettings();
    
    if (existing) {
      const [updated] = await db
        .update(siteSettings)
        .set({ ...settingsUpdate, updatedAt: new Date() })
        .where(eq(siteSettings.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(siteSettings).values(settingsUpdate).returning();
      return created;
    }
  }

  // Reviews
  async getReviews(): Promise<Review[]> {
    return db.select().from(reviews).orderBy(desc(reviews.createdAt));
  }

  async getApprovedReviewsByProduct(productId: string): Promise<Review[]> {
    return db
      .select()
      .from(reviews)
      .where(and(eq(reviews.productId, productId), eq(reviews.isApproved, true)))
      .orderBy(desc(reviews.createdAt));
  }

  async getPendingReviews(): Promise<Review[]> {
    return db
      .select()
      .from(reviews)
      .where(eq(reviews.isApproved, false))
      .orderBy(desc(reviews.createdAt));
  }

  async createReview(insertReview: InsertReview): Promise<Review> {
    const [review] = await db.insert(reviews).values(insertReview).returning();
    return review;
  }

  async approveReview(id: string): Promise<Review | undefined> {
    const [review] = await db
      .update(reviews)
      .set({ isApproved: true })
      .where(eq(reviews.id, id))
      .returning();
    return review || undefined;
  }

  async deleteReview(id: string): Promise<void> {
    await db.delete(reviews).where(eq(reviews.id, id));
  }

  async getAverageRating(productId: string): Promise<number> {
    const productReviews = await db
      .select()
      .from(reviews)
      .where(and(eq(reviews.productId, productId), eq(reviews.isApproved, true)));
    
    if (productReviews.length === 0) return 0;
    
    const sum = productReviews.reduce((acc, review) => acc + review.rating, 0);
    return sum / productReviews.length;
  }

  // Analytics
  async getAnalytics(dateFrom?: Date, dateTo?: Date): Promise<AnalyticsData> {
    let orderQuery = db.select().from(orders);
    
    if (dateFrom || dateTo) {
      const conditions = [];
      if (dateFrom) {
        conditions.push(sql`${orders.createdAt} >= ${dateFrom}`);
      }
      if (dateTo) {
        conditions.push(sql`${orders.createdAt} <= ${dateTo}`);
      }
      orderQuery = orderQuery.where(and(...conditions)) as any;
    }

    const filteredOrders = await orderQuery.orderBy(desc(orders.createdAt));
    const allProducts = await db.select().from(products);
    const allCategories = await db.select().from(categories);

    const totalRevenue = filteredOrders
      .reduce((sum, order) => sum + parseFloat(order.total), 0)
      .toFixed(2);

    const totalOrders = filteredOrders.length;
    const totalProducts = allProducts.length;
    
    const averageOrderValue = totalOrders > 0
      ? (parseFloat(totalRevenue) / totalOrders).toFixed(2)
      : "0.00";

    const recentOrders = filteredOrders.slice(0, 10);

    const lowStockProducts = allProducts
      .filter(p => p.stock < 10 && p.isActive)
      .sort((a, b) => a.stock - b.stock)
      .slice(0, 10);

    const statusCounts = new Map<string, number>();
    filteredOrders.forEach(order => {
      statusCounts.set(order.orderStatus, (statusCounts.get(order.orderStatus) || 0) + 1);
    });
    const ordersByStatus = Array.from(statusCounts.entries()).map(([status, count]) => ({
      status,
      count,
    }));

    const productSalesMap = new Map<string, { name: string; quantity: number; revenue: number }>();
    filteredOrders.forEach(order => {
      const items = order.items as Array<{ productId: string; name: string; price: string; quantity: number }>;
      items.forEach(item => {
        const existing = productSalesMap.get(item.productId) || { name: item.name, quantity: 0, revenue: 0 };
        existing.quantity += item.quantity;
        existing.revenue += parseFloat(item.price) * item.quantity;
        productSalesMap.set(item.productId, existing);
      });
    });

    const topSellingProducts: ProductSalesData[] = Array.from(productSalesMap.entries())
      .map(([productId, data]) => ({
        productId,
        productName: data.name,
        quantitySold: data.quantity,
        revenue: data.revenue.toFixed(2),
      }))
      .sort((a, b) => b.quantitySold - a.quantitySold)
      .slice(0, 10);

    const categorySalesMap = new Map<string, { name: string; orders: number; revenue: number }>();
    
    for (const order of filteredOrders) {
      const items = order.items as Array<{ productId: string; name: string; price: string; quantity: number }>;
      for (const item of items) {
        const product = allProducts.find(p => p.id === item.productId);
        const categoryId = product?.categoryId || 'uncategorized';
        const category = allCategories.find(c => c.id === categoryId);
        const categoryName = category?.name || 'Uncategorized';
        
        const existing = categorySalesMap.get(categoryId) || { name: categoryName, orders: 0, revenue: 0 };
        existing.orders += 1;
        existing.revenue += parseFloat(item.price) * item.quantity;
        categorySalesMap.set(categoryId, existing);
      }
    }

    const salesByCategory: CategorySalesData[] = Array.from(categorySalesMap.entries())
      .map(([categoryId, data]) => ({
        categoryId: categoryId === 'uncategorized' ? null : categoryId,
        categoryName: data.name,
        totalOrders: data.orders,
        revenue: data.revenue.toFixed(2),
      }))
      .sort((a, b) => parseFloat(b.revenue) - parseFloat(a.revenue));

    const dailyRevenueMap = new Map<string, number>();
    filteredOrders.forEach(order => {
      const dateKey = order.createdAt.toISOString().split('T')[0];
      dailyRevenueMap.set(dateKey, (dailyRevenueMap.get(dateKey) || 0) + parseFloat(order.total));
    });

    const revenueTrend = Array.from(dailyRevenueMap.entries())
      .map(([date, revenue]) => ({
        date,
        revenue: revenue.toFixed(2),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return {
      totalRevenue,
      totalOrders,
      totalProducts,
      averageOrderValue,
      ordersByStatus,
      recentOrders,
      topSellingProducts,
      lowStockProducts,
      salesByCategory,
      revenueTrend,
    };
  }

  // Admin User Methods
  async getAdminUserByUsername(username: string): Promise<AdminUser | undefined> {
    const [user] = await db.select().from(adminUsers).where(eq(adminUsers.username, username));
    return user;
  }

  async getAdminUserByEmail(email: string): Promise<AdminUser | undefined> {
    const [user] = await db.select().from(adminUsers).where(eq(adminUsers.email, email));
    return user;
  }

  async createAdminUser(user: InsertAdminUser): Promise<AdminUser> {
    const [newUser] = await db.insert(adminUsers).values(user).returning();
    return newUser;
  }

  async getAdminUserCount(): Promise<number> {
    const result = await db.select({ count: sql<number>`cast(count(*) as integer)` }).from(adminUsers);
    return result[0]?.count || 0;
  }

  async updateAdminPassword(userId: string, hashedPassword: string): Promise<void> {
    await db.update(adminUsers)
      .set({ password: hashedPassword })
      .where(eq(adminUsers.id, userId));
  }

  async createPasswordResetToken(adminUserId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    // console.log("[Storage] Creating password reset token...");
    // console.log("[Storage] adminUserId:", adminUserId);
    // console.log("[Storage] tokenHash (first 10):", tokenHash.substring(0, 10) + "...");
    // console.log("[Storage] expiresAt:", expiresAt);
    
    const result = await db.insert(passwordResetTokens).values({
      adminUserId,
      tokenHash,
      expiresAt,
    }).returning();
    
    // console.log("[Storage] Insert result:", result);
    // console.log("[Storage] Token created with ID:", result[0]?.id);
  }

  async getValidPasswordResetToken(tokenHash: string): Promise<{ id: string; adminUserId: string } | undefined> {
    // console.log("[Storage] Looking for valid token with hash (first 10):", tokenHash.substring(0, 10) + "...");
    
    // First, let's see ALL tokens in the database
    const allTokens = await db.select().from(passwordResetTokens);
    // console.log("[Storage] All tokens in database:", allTokens.length);
    allTokens.forEach((t, i) => {
      console.log(`[Storage] Token ${i + 1}: hash=${t.tokenHash.substring(0, 10)}..., used=${t.used}, expires=${t.expiresAt}`);
    });
    
    const [token] = await db.select({
      id: passwordResetTokens.id,
      adminUserId: passwordResetTokens.adminUserId,
    })
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.tokenHash, tokenHash),
          eq(passwordResetTokens.used, false),
          sql`${passwordResetTokens.expiresAt} > NOW()`
        )
      );
    
    // console.log("[Storage] Valid token found:", token ? "YES" : "NO");
    return token;
  }

  async markTokenAsUsed(tokenId: string): Promise<void> {
    await db.update(passwordResetTokens)
      .set({ used: true })
      .where(eq(passwordResetTokens.id, tokenId));
  }

  async cleanupExpiredTokens(): Promise<void> {
    await db.delete(passwordResetTokens)
      .where(sql`${passwordResetTokens.expiresAt} < NOW()`);
  }
}

export const storage = new DatabaseStorage();

