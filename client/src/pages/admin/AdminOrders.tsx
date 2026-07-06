import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Eye, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import type { Order } from "@shared/schema";
import { format } from "date-fns";

export default function AdminOrders() {
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();

  const { data: orders = [], isLoading } = useQuery<Order[]>({
    queryKey: ["/api/orders"],
  });

  const updateOrderMutation = useMutation({
    mutationFn: ({ id, status, field }: { id: string; status: string; field: "orderStatus" | "paymentStatus" }) =>
      apiRequest("PUT", `/api/orders/${id}`, { [field]: status }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      if (selectedOrder && selectedOrder.id === variables.id) {
        setSelectedOrder({
          ...selectedOrder,
          [variables.field]: variables.status,
        });
      }
      toast({ title: "Order updated successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update order", variant: "destructive" });
    },
  });

  const filteredOrders = orders.filter(
    (o) =>
      o.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.customerName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      pending: "outline",
      awaiting_verification: "secondary",
      processing: "secondary",
      shipped: "default",
      delivered: "default",
      cancelled: "destructive",
      paid: "default",
      failed: "destructive",
    };
    const displayNames: Record<string, string> = {
      awaiting_verification: "Awaiting Verification",
      pending: "Pending",
      processing: "Processing",
      shipped: "Shipped",
      delivered: "Delivered",
      cancelled: "Cancelled",
      paid: "Paid",
      failed: "Failed",
    };
    return <Badge variant={variants[status] || "outline"}>{displayNames[status] || status}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-serif font-bold mb-2" data-testid="text-page-heading">
          Orders
        </h1>
        <p className="text-muted-foreground">Manage customer orders and track deliveries</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by order number or customer name..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9 max-w-md"
          data-testid="input-search"
        />
      </div>

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order Number</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center">
                  Loading...
                </TableCell>
              </TableRow>
            ) : filteredOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center" data-testid="text-no-orders">
                  No orders found
                </TableCell>
              </TableRow>
            ) : (
              filteredOrders.map((order) => (
                <TableRow key={order.id} data-testid={`row-order-${order.id}`}>
                  <TableCell className="font-medium">{order.orderNumber}</TableCell>
                  <TableCell>{order.customerName}</TableCell>
                  <TableCell>{format(new Date(order.createdAt || ""), "MMM dd, yyyy")}</TableCell>
                  <TableCell>Rs.{parseFloat(order.total).toLocaleString()}</TableCell>
                  <TableCell>{getStatusBadge(order.paymentStatus)}</TableCell>
                  <TableCell>{getStatusBadge(order.orderStatus)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setSelectedOrder(order)}
                      data-testid={`button-view-${order.id}`}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedOrder && (
            <>
              <DialogHeader>
                <DialogTitle>Order Details - {selectedOrder.orderNumber}</DialogTitle>
              </DialogHeader>
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-semibold mb-2">Customer Information</h3>
                    <div className="space-y-1 text-sm">
                      <p data-testid="text-customer-name">
                        <span className="text-muted-foreground">Name:</span> {selectedOrder.customerName}
                      </p>
                      <p data-testid="text-customer-email">
                        <span className="text-muted-foreground">Email:</span> {selectedOrder.customerEmail}
                      </p>
                      <p data-testid="text-customer-phone">
                        <span className="text-muted-foreground">Phone:</span> {selectedOrder.customerPhone}
                      </p>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">Shipping Address</h3>
                    <div className="text-sm">
                      <p>{selectedOrder.shippingAddress}</p>
                      <p>
                        {selectedOrder.city}
                        {selectedOrder.postalCode && `, ${selectedOrder.postalCode}`}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">Order Items</h3>
                  <div className="space-y-2">
                    {Array.isArray(selectedOrder.items) &&
                      selectedOrder.items.map((item: any, idx: number) => (
                        <div
                          key={idx}
                          className="flex justify-between items-center border-b pb-2"
                          data-testid={`order-item-${idx}`}
                        >
                          <div>
                            <p className="font-medium">{item.name}</p>
                            <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                          </div>
                          <p className="font-semibold">
                            Rs.{(parseFloat(item.price) * item.quantity).toLocaleString()}
                          </p>
                        </div>
                      ))}
                  </div>
                  <div className="flex justify-between items-center mt-4 pt-4 border-t">
                    <span className="font-semibold">Total:</span>
                    <span className="text-xl font-bold text-primary" data-testid="text-order-total">
                      Rs.{parseFloat(selectedOrder.total).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-semibold mb-2">Payment Method</h3>
                    <Badge variant="outline" className="capitalize">
                      {selectedOrder.paymentMethod}
                    </Badge>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">Payment Status</h3>
                    <Select
                      value={selectedOrder.paymentStatus}
                      onValueChange={(value) =>
                        updateOrderMutation.mutate({
                          id: selectedOrder.id,
                          status: value,
                          field: "paymentStatus",
                        })
                      }
                    >
                      <SelectTrigger data-testid="select-payment-status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="awaiting_verification">Awaiting Verification</SelectItem>
                        <SelectItem value="paid">Paid</SelectItem>
                        <SelectItem value="failed">Failed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">Order Status</h3>
                  <Select
                    value={selectedOrder.orderStatus}
                    onValueChange={(value) =>
                      updateOrderMutation.mutate({
                        id: selectedOrder.id,
                        status: value,
                        field: "orderStatus",
                      })
                    }
                  >
                    <SelectTrigger data-testid="select-order-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="processing">Processing</SelectItem>
                      <SelectItem value="shipped">Shipped</SelectItem>
                      <SelectItem value="delivered">Delivered</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {selectedOrder.notes && (
                  <div>
                    <h3 className="font-semibold mb-2">Order Notes</h3>
                    <p className="text-sm text-muted-foreground" data-testid="text-order-notes">
                      {selectedOrder.notes}
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
