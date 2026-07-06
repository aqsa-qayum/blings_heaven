import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { Package, Truck, CheckCircle, Clock, XCircle } from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import type { Order } from "@shared/schema";

const trackingSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

type TrackingFormData = z.infer<typeof trackingSchema>;

export default function OrderTracking() {
  const [searchEmail, setSearchEmail] = useState<string>("");

  const form = useForm<TrackingFormData>({
    resolver: zodResolver(trackingSchema),
    defaultValues: {
      email: "",
    },
  });

  const { data: orders = [], isFetching, error, refetch } = useQuery<Order[]>({
    queryKey: ["/api/orders/track", searchEmail ? encodeURIComponent(searchEmail) : ""],
    enabled: !!searchEmail,
    staleTime: 0, // Always refetch when query is called
  });

  const onSubmit = async (data: TrackingFormData) => {
    setSearchEmail(data.email);
    if (data.email === searchEmail) {
      // If same email, force refetch
      await refetch();
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="w-5 h-5 text-yellow-600" />;
      case "processing":
        return <Package className="w-5 h-5 text-blue-600" />;
      case "shipped":
        return <Truck className="w-5 h-5 text-purple-600" />;
      case "delivered":
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case "cancelled":
        return <XCircle className="w-5 h-5 text-red-600" />;
      default:
        return <Clock className="w-5 h-5" />;
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "pending":
        return "secondary";
      case "processing":
        return "default";
      case "shipped":
        return "default";
      case "delivered":
        return "default";
      case "cancelled":
        return "destructive";
      default:
        return "secondary";
    }
  };

  const formatDate = (dateString: string | Date) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="container max-w-4xl mx-auto px-4 py-12">
      <div className="text-center mb-12">
        <h1 className="text-5xl font-serif font-bold mb-4" data-testid="text-page-heading">
          Track Your Order
        </h1>
        <p className="text-muted-foreground text-lg">
          Enter your email to view your order history and track your purchases
        </p>
      </div>

      <Card className="p-8 mb-12">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Address</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="email"
                      placeholder="Enter your email"
                      data-testid="input-tracking-email"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={isFetching} data-testid="button-track-order">
              {isFetching ? "Loading..." : "Track Orders"}
            </Button>
          </form>
        </Form>
      </Card>

      {isFetching && searchEmail && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">Loading your orders...</p>
        </div>
      )}

      {!isFetching && error && searchEmail && (
        <Card className="p-12 text-center border-destructive">
          <XCircle className="w-16 h-16 mx-auto mb-4 text-destructive" />
          <h3 className="text-2xl font-serif font-bold mb-2">Error Loading Orders</h3>
          <p className="text-muted-foreground">
            We couldn't load your orders. Please try again later.
          </p>
        </Card>
      )}

      {!isFetching && !error && searchEmail && orders.length === 0 && (
        <Card className="p-12 text-center">
          <Package className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-2xl font-serif font-bold mb-2">No Orders Found</h3>
          <p className="text-muted-foreground">
            We couldn't find any orders associated with this email address.
          </p>
        </Card>
      )}

      {!isFetching && orders.length > 0 && (
        <div className="space-y-6">
          <h2 className="text-3xl font-serif font-bold">Your Orders</h2>
          {orders.map((order) => (
            <Card key={order.id} className="overflow-hidden" data-testid={`card-order-${order.id}`}>
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Order Number</p>
                    <p className="font-mono font-semibold text-lg" data-testid={`text-order-number-${order.id}`}>
                      {order.orderNumber}
                    </p>
                  </div>
                  <Badge variant={getStatusBadgeVariant(order.orderStatus || "pending")} data-testid={`badge-status-${order.id}`}>
                    {order.orderStatus?.toUpperCase() || "PENDING"}
                  </Badge>
                </div>

                <div className="grid md:grid-cols-3 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Order Date</p>
                    <p className="font-medium">{formatDate(order.createdAt!)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Amount</p>
                    <p className="font-semibold text-lg text-primary">
                      Rs.{parseFloat(order.total).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Payment Method</p>
                    <p className="font-medium capitalize">{order.paymentMethod}</p>
                  </div>
                </div>

                <Separator className="my-4" />

                <div className="mb-4">
                  <p className="text-sm font-semibold mb-2">Order Status Timeline</p>
                  <div className="flex items-center gap-4">
                    {getStatusIcon(order.orderStatus || "pending")}
                    <div>
                      <p className="font-medium capitalize">{order.orderStatus || "Pending"}</p>
                      <p className="text-sm text-muted-foreground">
                        {order.orderStatus === "delivered"
                          ? "Your order has been delivered"
                          : order.orderStatus === "shipped"
                          ? "Your order is on the way"
                          : order.orderStatus === "processing"
                          ? "We're preparing your order"
                          : order.orderStatus === "cancelled"
                          ? "This order was cancelled"
                          : "We've received your order"}
                      </p>
                    </div>
                  </div>
                </div>

                <Separator className="my-4" />

                <div>
                  <p className="text-sm font-semibold mb-3">Order Items</p>
                  <div className="space-y-2">
                    {Array.isArray(order.items) && order.items.map((item: any, index: number) => (
                      <div
                        key={index}
                        className="flex justify-between items-center p-3 bg-muted/50 rounded-md"
                        data-testid={`item-${order.id}-${index}`}
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={item.image || "/api/placeholder/80/80"}
                            alt={item.name}
                            className="w-16 h-16 object-cover rounded"
                          />
                          <div>
                            <p className="font-medium">{item.name}</p>
                            <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                          </div>
                        </div>
                        <p className="font-semibold">Rs.{parseFloat(item.price).toLocaleString()}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator className="my-4" />

                <div>
                  <p className="text-sm font-semibold mb-2">Shipping Address</p>
                  <p className="text-muted-foreground">
                    {order.shippingAddress}, {order.city}
                    {order.postalCode && ` - ${order.postalCode}`}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
