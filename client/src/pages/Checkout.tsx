import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { ArrowLeft, Check, Upload, Copy, Building2, CreditCard, Truck, Loader2, Package } from "lucide-react";
import { StripePayment } from "@/components/StripePayment";
import type { CartItem, SiteSettings } from "@shared/schema";
import { trackMetaEvent } from "@/lib/metaPixel";

interface CheckoutProps {
  cartItems: CartItem[];
  onOrderComplete: () => void;
}

const checkoutSchema = z.object({
  customerName: z.string().min(2, "Name must be at least 2 characters"),
  customerEmail: z.string().email("Invalid email address"),
  customerPhone: z.string().min(10, "Phone number must be at least 10 characters"),
  shippingAddress: z.string().min(10, "Address must be at least 10 characters"),
  city: z.string().min(2, "City is required"),
  postalCode: z.string().optional(),
  paymentMethod: z.enum(["bank_transfer", "cod", "stripe"]),
  paymentReceiptUrl: z.string().optional(),
  notes: z.string().optional(),
});

type CheckoutFormData = z.infer<typeof checkoutSchema>;

export default function Checkout({ cartItems, onOrderComplete }: CheckoutProps) {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [receiptUrl, setReceiptUrl] = useState<string>("");
  const [isUploadingReceipt, setIsUploadingReceipt] = useState(false);
  const [showStripePayment, setShowStripePayment] = useState(false);
  const [stripeOrderNumber, setStripeOrderNumber] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: siteSettings, isLoading: isLoadingSettings } = useQuery<SiteSettings>({
    queryKey: ["/api/site-settings"],
  });

  const form = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      customerName: "",
      customerEmail: "",
      customerPhone: "",
      shippingAddress: "",
      city: "",
      postalCode: "",
      paymentMethod: "cod",
      paymentReceiptUrl: "",
      notes: "",
    },
  });

  const selectedPaymentMethod = form.watch("paymentMethod");
  
  // Calculate shipping cost from site settings
  const isFreeShipping = siteSettings?.freeShipping ?? true;
  const shippingCost = isFreeShipping ? 0 : parseFloat(siteSettings?.shippingCost || "0");

  const handleReceiptUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file",
        description: "Please upload an image file (JPG, PNG, etc.)",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please upload an image smaller than 5MB",
        variant: "destructive",
      });
      return;
    }

    setIsUploadingReceipt(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      
      const response = await fetch("/api/upload/receipt", {
        method: "POST",
        body: formData,
      });
      
      if (!response.ok) throw new Error("Upload failed");
      
      const data = await response.json();
      setReceiptUrl(data.url);
      form.setValue("paymentReceiptUrl", data.url);
      toast({
        title: "Receipt uploaded",
        description: "Your payment receipt has been uploaded successfully.",
      });
    } catch (error) {
      toast({
        title: "Upload failed",
        description: "Failed to upload receipt. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploadingReceipt(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: `${label} copied to clipboard`,
    });
  };

  const createOrderMutation = useMutation({
    mutationFn: async (data: CheckoutFormData & { stripePaymentIntentId?: string }) => {
      const itemsSubtotal = cartItems.reduce((sum, item) => sum + parseFloat(item.price) * item.quantity, 0);
      const orderShippingCost = isFreeShipping ? 0 : parseFloat(siteSettings?.shippingCost || "0");
      const orderTotal = itemsSubtotal + orderShippingCost;
      
      // Set payment status based on method
      let paymentStatus = "pending";
      if (data.paymentMethod === "bank_transfer") {
        paymentStatus = "awaiting_verification";
      } else if (data.paymentMethod === "stripe" && data.stripePaymentIntentId) {
        paymentStatus = "paid";
      }
      
      return apiRequest("POST", "/api/orders", {
        ...data,
        items: cartItems,
        subtotal: itemsSubtotal.toFixed(2),
        shippingCost: orderShippingCost.toFixed(2),
        total: orderTotal.toFixed(2),
        paymentStatus,
      });
    },
    onSuccess: (_, variables) => {
      setOrderPlaced(true);
      onOrderComplete();
      const itemsSubtotal = cartItems.reduce((sum, item) => sum + parseFloat(item.price) * item.quantity, 0);
      const orderShippingCost = isFreeShipping ? 0 : parseFloat(siteSettings?.shippingCost || "0");
      const purchaseValue = Number((itemsSubtotal + orderShippingCost).toFixed(2));
      trackMetaEvent("Purchase", {
        value: purchaseValue,
        currency: "PKR",
        content_type: "product",
        num_items: cartItems.length,
      });
      const messages: Record<string, string> = {
        bank_transfer: "Thank you! We will verify your payment and process your order.",
        stripe: "Thank you! Your payment has been processed and your order is confirmed.",
        cod: "Thank you for your purchase. We'll contact you soon.",
      };
      toast({
        title: "Order placed successfully!",
        description: messages[variables.paymentMethod] || messages.cod,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to place order. Please try again.",
        variant: "destructive",
      });
    },
  });

  const generateOrderNumber = () => {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `BH-${timestamp}-${random}`;
  };

  const onSubmit = (data: CheckoutFormData) => {
    if (data.paymentMethod === "bank_transfer" && !receiptUrl) {
      toast({
        title: "Receipt required",
        description: "Please upload your payment receipt before placing the order.",
        variant: "destructive",
      });
      return;
    }
    
    if (data.paymentMethod === "stripe") {
      const orderNum = generateOrderNumber();
      setStripeOrderNumber(orderNum);
      setShowStripePayment(true);
      return;
    }
    
    createOrderMutation.mutate(data);
  };

  const handleStripePaymentSuccess = (paymentIntentId: string) => {
    const formData = form.getValues();
    createOrderMutation.mutate({
      ...formData,
      stripePaymentIntentId: paymentIntentId,
    });
    setShowStripePayment(false);
  };

  const handleStripePaymentError = (error: string) => {
    toast({
      title: "Payment failed",
      description: error,
      variant: "destructive",
    });
    setShowStripePayment(false);
  };

  if (cartItems.length === 0 && !orderPlaced) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-3xl font-serif font-bold mb-4">Your cart is empty</h1>
        <Button asChild>
          <Link href="/products">Continue Shopping</Link>
        </Button>
      </div>
    );
  }

  if (orderPlaced) {
    return (
      <div className="container mx-auto px-4 py-16">
        <Card className="max-w-2xl mx-auto p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-green-600 dark:text-green-400" />
          </div>
          <h1 className="text-3xl font-serif font-bold mb-4" data-testid="text-order-success">
            Order Placed Successfully!
          </h1>
          <p className="text-muted-foreground mb-8">
            Thank you for your order. We'll contact you soon to confirm delivery details.
          </p>
          <Button asChild>
            <Link href="/">Back to Home</Link>
          </Button>
        </Card>
      </div>
    );
  }

  const subtotal = cartItems.reduce((sum, item) => sum + parseFloat(item.price) * item.quantity, 0);

  return (
    <div className="container mx-auto px-4 py-8">
      <Button
        variant="ghost"
        asChild
        className="mb-6"
        data-testid="button-back"
      >
        <Link href="/products">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Continue Shopping
        </Link>
      </Button>

      <h1 className="text-4xl font-serif font-bold mb-8" data-testid="text-page-heading">
        Checkout
      </h1>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <Card className="p-6">
                <h2 className="text-2xl font-serif font-semibold mb-4">Contact Information</h2>
                <div className="grid md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="customerName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="customerEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input type="email" {...field} data-testid="input-email" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="customerPhone"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl>
                          <Input placeholder="+92 300 1234567" {...field} data-testid="input-phone" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </Card>

              <Card className="p-6">
                <h2 className="text-2xl font-serif font-semibold mb-4">Shipping Address</h2>
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="shippingAddress"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Street Address</FormLabel>
                        <FormControl>
                          <Textarea {...field} data-testid="input-address" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="city"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>City</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-city" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="postalCode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Postal Code (Optional)</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-postal" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </Card>

              {/* Shipping Method Box */}
              <Card className="p-6">
                <h2 className="text-2xl font-serif font-semibold mb-4 flex items-center gap-2">
                  <Package className="w-6 h-6" />
                  Shipping Method
                </h2>
                <div className="rounded-lg border p-4 bg-accent/20">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Truck className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold">Standard Shipping</p>
                        <p className="text-sm text-muted-foreground">Delivery within 3-5 business days</p>
                      </div>
                    </div>
                    <span className="font-bold text-lg text-primary" data-testid="text-shipping-cost">
                      {isFreeShipping ? "Free" : `Rs.${shippingCost.toLocaleString()}`}
                    </span>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <h2 className="text-2xl font-serif font-semibold mb-4">Payment Method</h2>
                <FormField
                  control={form.control}
                  name="paymentMethod"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                          className="space-y-3"
                        >
                          <div className="flex items-center space-x-3 rounded-lg border p-4 hover-elevate" data-testid="radio-bank-transfer">
                            <RadioGroupItem value="bank_transfer" id="bank_transfer" />
                            <label htmlFor="bank_transfer" className="flex-1 cursor-pointer">
                              <div className="flex items-center gap-2">
                                <Building2 className="w-5 h-5 text-primary" />
                                <span className="font-semibold">Bank Transfer</span>
                              </div>
                              <div className="text-sm text-muted-foreground">Transfer to our bank account and upload receipt</div>
                            </label>
                          </div>
                          <div className="flex items-center space-x-3 rounded-lg border p-4 hover-elevate" data-testid="radio-cod">
                            <RadioGroupItem value="cod" id="cod" />
                            <label htmlFor="cod" className="flex-1 cursor-pointer">
                              <div className="flex items-center gap-2">
                                <Truck className="w-5 h-5 text-primary" />
                                <span className="font-semibold">Cash on Delivery</span>
                              </div>
                              <div className="text-sm text-muted-foreground">Pay when you receive your order</div>
                            </label>
                          </div>
                          <div className="flex items-center space-x-3 rounded-lg border p-4 hover-elevate" data-testid="radio-stripe">
                            <RadioGroupItem value="stripe" id="stripe" />
                            <label htmlFor="stripe" className="flex-1 cursor-pointer">
                              <div className="flex items-center gap-2">
                                <CreditCard className="w-5 h-5 text-primary" />
                                <span className="font-semibold">Credit/Debit Card</span>
                              </div>
                              <div className="text-sm text-muted-foreground">Pay securely with your card via Stripe</div>
                            </label>
                          </div>
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Bank Transfer Details */}
                {selectedPaymentMethod === "bank_transfer" && (
                  <div className="mt-6 space-y-4">
                    <div className="p-4 rounded-lg bg-accent/30 border border-primary/20">
                      <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                        <CreditCard className="w-5 h-5" />
                        Bank Account Details
                      </h3>
                      {siteSettings?.bankName ? (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between py-2 border-b border-border/50">
                            <span className="text-muted-foreground">Bank Name:</span>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{siteSettings.bankName}</span>
                              <Button 
                                type="button"
                                variant="ghost" 
                                size="icon" 
                                className="h-6 w-6"
                                onClick={() => copyToClipboard(siteSettings.bankName || "", "Bank name")}
                                data-testid="button-copy-bank-name"
                              >
                                <Copy className="w-3 h-3" />
                              </Button>
                            </div>
                          </div>
                          <div className="flex items-center justify-between py-2 border-b border-border/50">
                            <span className="text-muted-foreground">Account Title:</span>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{siteSettings.bankAccountTitle}</span>
                              <Button 
                                type="button"
                                variant="ghost" 
                                size="icon" 
                                className="h-6 w-6"
                                onClick={() => copyToClipboard(siteSettings.bankAccountTitle || "", "Account title")}
                                data-testid="button-copy-account-title"
                              >
                                <Copy className="w-3 h-3" />
                              </Button>
                            </div>
                          </div>
                          <div className="flex items-center justify-between py-2 border-b border-border/50">
                            <span className="text-muted-foreground">Account Number:</span>
                            <div className="flex items-center gap-2">
                              <span className="font-medium font-mono">{siteSettings.bankAccountNumber}</span>
                              <Button 
                                type="button"
                                variant="ghost" 
                                size="icon" 
                                className="h-6 w-6"
                                onClick={() => copyToClipboard(siteSettings.bankAccountNumber || "", "Account number")}
                                data-testid="button-copy-account-number"
                              >
                                <Copy className="w-3 h-3" />
                              </Button>
                            </div>
                          </div>
                          {siteSettings.bankIban && (
                            <div className="flex items-center justify-between py-2 border-b border-border/50">
                              <span className="text-muted-foreground">IBAN:</span>
                              <div className="flex items-center gap-2">
                                <span className="font-medium font-mono text-sm">{siteSettings.bankIban}</span>
                                <Button 
                                  type="button"
                                  variant="ghost" 
                                  size="icon" 
                                  className="h-6 w-6"
                                  onClick={() => copyToClipboard(siteSettings.bankIban || "", "IBAN")}
                                  data-testid="button-copy-iban"
                                >
                                  <Copy className="w-3 h-3" />
                                </Button>
                              </div>
                            </div>
                          )}
                          {siteSettings.bankBranchCode && (
                            <div className="flex items-center justify-between py-2">
                              <span className="text-muted-foreground">Branch Code:</span>
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{siteSettings.bankBranchCode}</span>
                                <Button 
                                  type="button"
                                  variant="ghost" 
                                  size="icon" 
                                  className="h-6 w-6"
                                  onClick={() => copyToClipboard(siteSettings.bankBranchCode || "", "Branch code")}
                                  data-testid="button-copy-branch-code"
                                >
                                  <Copy className="w-3 h-3" />
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-muted-foreground text-sm">
                          Bank details not configured. Please contact us for payment information.
                        </p>
                      )}
                    </div>

                    {/* Receipt Upload */}
                    <div className="p-4 rounded-lg border border-dashed border-primary/50 bg-card">
                      <h4 className="font-semibold mb-2">Upload Payment Receipt</h4>
                      <p className="text-sm text-muted-foreground mb-4">
                        After making the bank transfer, please upload a screenshot or photo of the payment receipt.
                      </p>
                      
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleReceiptUpload}
                        accept="image/*"
                        className="hidden"
                        data-testid="input-receipt-file"
                      />
                      
                      {receiptUrl ? (
                        <div className="space-y-3">
                          <div className="relative rounded-lg overflow-hidden border">
                            <img 
                              src={receiptUrl} 
                              alt="Payment receipt" 
                              className="w-full max-h-48 object-contain bg-muted"
                              data-testid="img-receipt-preview"
                            />
                          </div>
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => fileInputRef.current?.click()}
                              disabled={isUploadingReceipt}
                              data-testid="button-change-receipt"
                            >
                              Change Receipt
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setReceiptUrl("");
                                form.setValue("paymentReceiptUrl", "");
                              }}
                              data-testid="button-remove-receipt"
                            >
                              Remove
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isUploadingReceipt}
                          className="w-full h-24 border-dashed"
                          data-testid="button-upload-receipt"
                        >
                          {isUploadingReceipt ? (
                            <div className="flex items-center gap-2">
                              <Loader2 className="w-5 h-5 animate-spin" />
                              <span>Uploading...</span>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-2">
                              <Upload className="w-6 h-6" />
                              <span>Click to upload receipt</span>
                            </div>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {/* Stripe Payment */}
                {selectedPaymentMethod === "stripe" && showStripePayment && (
                  <div className="mt-6">
                    <StripePayment
                      amount={subtotal + shippingCost}
                      customerEmail={form.getValues("customerEmail")}
                      orderNumber={stripeOrderNumber}
                      onPaymentSuccess={handleStripePaymentSuccess}
                      onPaymentError={handleStripePaymentError}
                    />
                  </div>
                )}
              </Card>

              <Card className="p-6">
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Order Notes (Optional)</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Any special instructions?" {...field} data-testid="input-notes" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </Card>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={createOrderMutation.isPending || isLoadingSettings || (selectedPaymentMethod === "stripe" && showStripePayment)}
                data-testid="button-place-order"
              >
                {createOrderMutation.isPending 
                  ? "Processing..." 
                  : isLoadingSettings
                    ? "Loading..."
                    : selectedPaymentMethod === "stripe" && !showStripePayment
                      ? "Continue to Payment"
                      : "Place Order"}
              </Button>
            </form>
          </Form>
        </div>

        <div className="lg:col-span-1">
          <Card className="p-6 sticky top-24">
            <h2 className="text-2xl font-serif font-semibold mb-4">Order Summary</h2>
            <div className="space-y-3 mb-4">
              {cartItems.map((item) => (
                <div key={item.productId} className="flex gap-3" data-testid={`order-item-${item.productId}`}>
                  <img src={item.image} alt={item.name} className="w-16 h-16 rounded object-cover" />
                  <div className="flex-1">
                    <p className="font-medium line-clamp-1">{item.name}</p>
                    <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                  </div>
                  <p className="font-semibold">
                    Rs.{(parseFloat(item.price) * item.quantity).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
            <div className="border-t pt-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal:</span>
                <span data-testid="text-order-subtotal">
                  Rs.{subtotal.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping:</span>
                <span data-testid="text-order-shipping">
                  {isFreeShipping ? "Free" : `Rs.${shippingCost.toLocaleString()}`}
                </span>
              </div>
              <div className="flex justify-between text-lg font-semibold pt-2 border-t">
                <span>Total:</span>
                <span className="text-primary" data-testid="text-order-total">
                  Rs.{(subtotal + shippingCost).toLocaleString()}
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
