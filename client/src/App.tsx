import { Switch, Route, useLocation, Redirect } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CartSheet } from "@/components/CartSheet";
import { AuthProvider, useAuth } from "@/lib/auth";
import Home from "@/pages/Home";
import Products from "@/pages/Products";
import ProductDetail from "@/pages/ProductDetail";
import Checkout from "@/pages/Checkout";
import OrderTracking from "@/pages/OrderTracking";
import About from "@/pages/About";
import Contact from "@/pages/Contact";
import AdminLogin from "@/pages/AdminLogin";
import AdminSetup from "@/pages/AdminSetup";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminProducts from "@/pages/admin/AdminProducts";
import AdminCategories from "@/pages/admin/AdminCategories";
import AdminOrders from "@/pages/admin/AdminOrders";
import AdminReviews from "@/pages/admin/AdminReviews";
import AdminSettings from "@/pages/admin/AdminSettings";
import NotFound from "@/pages/not-found";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Product, CartItem, SiteSettings } from "@shared/schema";
import { trackMetaEvent } from "@/lib/metaPixel";

function CustomerLayout({ children }: { children: (props: { onAddToCart: (product: Product, quantity?: number) => void; cartItems: CartItem[]; clearCart: () => void }) => React.ReactNode }) {
  const [cartOpen, setCartOpen] = useState(false);
  const [, navigate] = useLocation();
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem("cart");
    return saved ? JSON.parse(saved) : [];
  });

  const { data: siteSettings } = useQuery<SiteSettings>({
    queryKey: ["/api/site-settings"],
  });

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cartItems));
  }, [cartItems]);

  const addToCart = (product: Product, quantity = 1) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        return prev.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      const mainImage = product.images && product.images.length > 0 ? product.images[0] : "/api/placeholder/100/100";
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          price: product.price,
          image: mainImage,
          quantity,
        },
      ];
    });
    setCartOpen(true);
    trackMetaEvent("AddToCart");
    // trackMetaEvent("AddToCart", {
    //   value: product.price,
    //   currency: "PKR",
    //   content_name: product.name,
    // });
  };

  const updateQuantity = (productId: string, quantity: number) => {
    setCartItems((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, quantity } : item
      )
    );
  };

  const removeItem = (productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.productId !== productId));
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const handleCheckout = () => {
    navigate("/checkout");
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        cartItemCount={cartItems.reduce((sum, item) => sum + item.quantity, 0)}
        siteName={siteSettings?.siteName || "Blings Heaven"}
        logoUrl={siteSettings?.logoUrl}
        onCartClick={() => setCartOpen(true)}
      />
      <main className="flex-1">{children({ onAddToCart: addToCart, cartItems, clearCart })}</main>
      <Footer
        siteName={siteSettings?.siteName || "Blings Heaven"}
        contactEmail={siteSettings?.contactEmail}
        contactPhone={siteSettings?.contactPhone}
        whatsappNumber={siteSettings?.whatsappNumber}
      />
      <CartSheet
        open={cartOpen}
        onOpenChange={setCartOpen}
        items={cartItems}
        onUpdateQuantity={updateQuantity}
        onRemoveItem={removeItem}
        onCheckout={handleCheckout}
      />
      {cartItems.length > 0 && (
        <div className="fixed bottom-4 right-4 md:hidden z-40">
          <button
            onClick={() => setCartOpen(true)}
            className="w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center"
            data-testid="button-floating-cart"
          >
            <span className="sr-only">Cart</span>
            <span className="font-bold">{cartItems.reduce((sum, item) => sum + item.quantity, 0)}</span>
          </button>
        </div>
      )}
    </div>
  );
}

function AdminLayout({ children }: { children: React.ReactNode }) {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AdminSidebar />
        <div className="flex flex-col flex-1">
          <header className="flex items-center gap-2 border-b px-4 py-3">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <h2 className="text-lg font-semibold">Blings Heaven Admin</h2>
          </header>
          <main className="flex-1 overflow-y-auto p-8">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function ProtectedAdminRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!loading && !user) {
      setLocation("/admin/login");
    }
  }, [user, loading, setLocation]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return <>{children}</>;
}

function Router() {
  const [location] = useLocation();
  const isAdminRoute = location.startsWith("/admin");

  if (isAdminRoute) {
    if (location === "/admin/login" || location === "/admin/setup" || location === "/admin/forgot-password" || location.startsWith("/admin/reset-password")) {
      return (
        <Switch>
          <Route path="/admin/login" component={AdminLogin} />
          <Route path="/admin/setup" component={AdminSetup} />
          <Route path="/admin/forgot-password" component={ForgotPassword} />
          <Route path="/admin/reset-password" component={ResetPassword} />
        </Switch>
      );
    }

    return (
      <ProtectedAdminRoute>
        <AdminLayout>
          <Switch>
            <Route path="/admin" component={AdminDashboard} />
            <Route path="/admin/products" component={AdminProducts} />
            <Route path="/admin/categories" component={AdminCategories} />
            <Route path="/admin/orders" component={AdminOrders} />
            <Route path="/admin/reviews" component={AdminReviews} />
            <Route path="/admin/settings" component={AdminSettings} />
            <Route component={NotFound} />
          </Switch>
        </AdminLayout>
      </ProtectedAdminRoute>
    );
  }

  return (
    <CustomerLayout>
      {({ onAddToCart, cartItems, clearCart }) => (
        <Switch>
          <Route path="/">
            {() => <Home onAddToCart={onAddToCart} />}
          </Route>
          <Route path="/products">
            {() => <Products onAddToCart={onAddToCart} />}
          </Route>
          <Route path="/product/:slug">
            {() => <ProductDetail onAddToCart={onAddToCart} />}
          </Route>
          <Route path="/track-order">
            {() => <OrderTracking />}
          </Route>
          <Route path="/checkout">
            {() => (
              <Checkout
                cartItems={cartItems}
                onOrderComplete={() => {
                  clearCart();
                  localStorage.removeItem("cart");
                }}
              />
            )}
          </Route>
          <Route path="/about">
            {() => <About />}
          </Route>
          <Route path="/contact">
            {() => <Contact />}
          </Route>
          <Route component={NotFound} />
        </Switch>
      )}
    </CustomerLayout>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Router />
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
