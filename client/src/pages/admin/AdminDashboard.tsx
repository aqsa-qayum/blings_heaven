import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Package,
  ShoppingBag,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Package2,
  PieChart,
  BarChart3,
} from "lucide-react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import type { AnalyticsData, ProductSalesData, CategorySalesData } from "server/storage";
import type { Order } from "@shared/schema";

export default function AdminDashboard() {
  const { data: analytics, isLoading } = useQuery<AnalyticsData>({
    queryKey: ["/api/analytics"],
  });

  if (isLoading || !analytics) {
    return (
      <div className="space-y-8">
        <h1 className="text-4xl font-serif font-bold" data-testid="text-page-heading">
          Dashboard
        </h1>
        <p className="text-muted-foreground">Loading analytics...</p>
      </div>
    );
  }

  const stats = [
    {
      title: "Total Revenue",
      value: `Rs.${parseFloat(analytics.totalRevenue).toLocaleString()}`,
      icon: DollarSign,
      description: "All time revenue",
    },
    {
      title: "Total Orders",
      value: analytics.totalOrders,
      icon: ShoppingBag,
      description: `${analytics.ordersByStatus.find(s => s.status === 'pending')?.count || 0} pending`,
    },
    {
      title: "Total Products",
      value: analytics.totalProducts,
      icon: Package,
      description: `${analytics.lowStockProducts.length} low stock`,
    },
    {
      title: "Avg. Order Value",
      value: `Rs.${parseFloat(analytics.averageOrderValue).toLocaleString()}`,
      icon: TrendingUp,
      description: "Per order average",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-serif font-bold mb-2" data-testid="text-page-heading">
          Analytics Dashboard
        </h1>
        <p className="text-muted-foreground">
          Comprehensive overview of your store performance
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title} data-testid={`card-stat-${stat.title.toLowerCase().replace(/[.\s]/g, "-")}`}>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid={`text-stat-value-${stat.title.toLowerCase().replace(/[.\s]/g, "-")}`}>
                {stat.value}
              </div>
              <p className="text-xs text-muted-foreground mt-1">{stat.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5" />
              Recent Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analytics.recentOrders.length === 0 ? (
              <p className="text-muted-foreground text-sm" data-testid="text-no-orders">
                No orders yet
              </p>
            ) : (
              <div className="space-y-3">
                {analytics.recentOrders.map((order: Order) => (
                  <div
                    key={order.id}
                    className="flex justify-between items-center border-b pb-3 last:border-0 last:pb-0"
                    data-testid={`order-${order.id}`}
                  >
                    <div className="flex-1">
                      <p className="font-medium text-sm">{order.orderNumber}</p>
                      <p className="text-xs text-muted-foreground">{order.customerName}</p>
                      <p className="text-xs text-muted-foreground">
                        {order.createdAt && new Date(order.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-sm">Rs.{parseFloat(order.total).toLocaleString()}</p>
                      <Badge 
                        variant={order.orderStatus === 'cancelled' ? 'destructive' : 'secondary'}
                        className="capitalize"
                      >
                        {order.orderStatus}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Low Stock Alert
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analytics.lowStockProducts.length === 0 ? (
              <p className="text-muted-foreground text-sm" data-testid="text-no-low-stock">
                All products have sufficient stock
              </p>
            ) : (
              <div className="space-y-3">
                {analytics.lowStockProducts.map((product) => (
                  <div
                    key={product.id}
                    className="flex justify-between items-center border-b pb-3 last:border-0 last:pb-0"
                    data-testid={`low-stock-${product.id}`}
                  >
                    <div className="flex-1">
                      <p className="font-medium text-sm">{product.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Stock: <span className={(product.stock ?? 0) === 0 ? "text-destructive font-bold" : (product.stock ?? 0) < 5 ? "text-yellow-600 font-bold" : ""}>
                          {product.stock ?? 0}
                        </span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">Rs.{parseFloat(product.price).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Package2 className="h-5 w-5" />
              Top Selling Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analytics.topSellingProducts.length === 0 ? (
              <p className="text-muted-foreground text-sm">No sales data yet</p>
            ) : (
              <div className="space-y-3">
                {analytics.topSellingProducts.map((product: ProductSalesData, index) => (
                  <div
                    key={product.productId}
                    className="flex justify-between items-center border-b pb-3 last:border-0 last:pb-0"
                    data-testid={`top-product-${product.productId}`}
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{product.productName}</p>
                        <p className="text-xs text-muted-foreground">
                          {product.quantitySold} sold
                        </p>
                      </div>
                    </div>
                    <p className="font-semibold text-sm">Rs.{parseFloat(product.revenue).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5" />
              Sales by Category
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analytics.salesByCategory.length === 0 ? (
              <p className="text-muted-foreground text-sm">No category sales data yet</p>
            ) : (
              <div className="space-y-3">
                {analytics.salesByCategory.map((category: CategorySalesData) => (
                  <div
                    key={category.categoryId || 'uncategorized'}
                    className="flex justify-between items-center border-b pb-3 last:border-0 last:pb-0"
                    data-testid={`category-${category.categoryId || 'uncategorized'}`}
                  >
                    <div className="flex-1">
                      <p className="font-medium text-sm">{category.categoryName}</p>
                      <p className="text-xs text-muted-foreground">
                        {category.totalOrders} order{category.totalOrders !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <p className="font-semibold text-sm">Rs.{parseFloat(category.revenue).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Revenue Trend
          </CardTitle>
        </CardHeader>
        <CardContent>
          {analytics.revenueTrend && analytics.revenueTrend.length > 0 ? (
            <ChartContainer
              config={{
                revenue: {
                  label: "Revenue",
                  color: "hsl(var(--primary))",
                },
              }}
              className="h-80"
            >
              <BarChart data={analytics.revenueTrend} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(value) => {
                    const date = new Date(value);
                    return `${date.getMonth() + 1}/${date.getDate()}`;
                  }}
                  className="text-xs"
                />
                <YAxis 
                  tickFormatter={(value) => `Rs.${(value / 1000).toFixed(0)}k`}
                  className="text-xs"
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(value) => `Rs.${parseFloat(value as string).toLocaleString()}`}
                      labelFormatter={(label) => new Date(label).toLocaleDateString()}
                    />
                  }
                />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          ) : (
            <div className="flex items-center justify-center h-80">
              <p className="text-muted-foreground">No revenue data available yet</p>
            </div>
          )}
        </CardContent>
      </Card>

      {analytics.ordersByStatus.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Orders by Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {analytics.ordersByStatus.map((statusData) => (
                <div
                  key={statusData.status}
                  className="text-center p-4 rounded-md bg-muted"
                  data-testid={`status-${statusData.status}`}
                >
                  <p className="text-2xl font-bold">{statusData.count}</p>
                  <p className="text-sm text-muted-foreground capitalize">{statusData.status}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
