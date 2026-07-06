import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useRoute, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { ShoppingCart, ArrowLeft, Minus, Plus, Star } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Product, Review, InsertReview } from "@shared/schema";
import { insertReviewSchema } from "@shared/schema";

interface ProductDetailProps {
  onAddToCart: (product: Product, quantity?: number) => void;
}

export default function ProductDetail({ onAddToCart }: ProductDetailProps) {
  const [, params] = useRoute("/product/:slug");
  const slug = params?.slug;
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const { toast } = useToast();

  const { data: product, isLoading } = useQuery<Product>({
    queryKey: ["/api/products/slug", slug],
    enabled: !!slug,
  });

  const { data: relatedProducts = [] } = useQuery<Product[]>({
    queryKey: ["/api/products/related", product?.categoryId],
    enabled: !!product?.categoryId,
  });

  const { data: reviews = [], isLoading: reviewsLoading } = useQuery<Review[]>({
    queryKey: ["/api/reviews/product", product?.id],
    enabled: !!product?.id,
  });

  const { data: ratingData } = useQuery<{ rating: number; average: number }>({
    queryKey: ["/api/reviews/rating", product?.id],
    enabled: !!product?.id,
  });

  const form = useForm<InsertReview>({
    resolver: zodResolver(insertReviewSchema),
    defaultValues: {
      productId: product?.id || "",
      customerName: "",
      customerEmail: "",
      rating: 5,
      comment: "",
    },
  });

  const submitReviewMutation = useMutation({
    mutationFn: async (data: InsertReview) => {
      return apiRequest("POST", "/api/reviews", data);
    },
    onSuccess: () => {
      toast({
        title: "Review submitted!",
        description: "Your review is pending approval and will be visible soon.",
      });
      form.reset({
        productId: product?.id || "",
        customerName: "",
        customerEmail: "",
        rating: 5,
        comment: "",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/reviews/product", product?.id] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit review. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmitReview = (data: InsertReview) => {
    if (!product) return;
    submitReviewMutation.mutate({ ...data, productId: product.id });
  };

  const StarRating = ({ rating, onChange }: { rating: number; onChange?: (rating: number) => void }) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange?.(star)}
            className={onChange ? "cursor-pointer hover-elevate" : ""}
            disabled={!onChange}
            data-testid={`button-star-${star}`}
          >
            <Star
              className={`w-5 h-5 ${star <= rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"}`}
            />
          </button>
        ))}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="grid md:grid-cols-2 gap-8 animate-pulse">
          <div className="aspect-square bg-muted rounded-lg" />
          <div className="space-y-4">
            <div className="h-8 bg-muted rounded w-3/4" />
            <div className="h-6 bg-muted rounded w-1/4" />
            <div className="h-20 bg-muted rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-serif font-bold mb-4">Product Not Found</h1>
        <Button asChild>
          <Link href="/products">Back to Products</Link>
        </Button>
      </div>
    );
  }

  const hasDiscount = product.compareAtPrice && parseFloat(product.compareAtPrice) > parseFloat(product.price);
  const discountPercentage = hasDiscount
    ? Math.round(((parseFloat(product.compareAtPrice!) - parseFloat(product.price)) / parseFloat(product.compareAtPrice!)) * 100)
    : 0;

  const images = product.images && product.images.length > 0 ? product.images : ["/api/placeholder/800/800"];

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
          Back to Products
        </Link>
      </Button>

      <div className="grid md:grid-cols-2 gap-8 mb-16">
        <div className="space-y-4">
          <div className="golden-border-thick rounded-lg overflow-hidden aspect-square">
            <img
              src={images[selectedImage]}
              alt={product.name}
              className="w-full h-full object-cover"
              data-testid="img-product-main"
            />
          </div>
          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(idx)}
                  className={`golden-border rounded-lg overflow-hidden aspect-square ${
                    selectedImage === idx ? "ring-2 ring-primary" : ""
                  }`}
                  data-testid={`button-thumb-${idx}`}
                >
                  <img src={img} alt={`${product.name} ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <h1 className="text-4xl font-serif font-bold mb-2" data-testid="text-product-name">
              {product.name}
            </h1>
            {hasDiscount && (
              <Badge variant="destructive" className="text-lg px-3 py-1" data-testid="badge-discount">
                {discountPercentage}% OFF
              </Badge>
            )}
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-4xl font-bold text-primary" data-testid="text-product-price">
              Rs.{parseFloat(product.price).toLocaleString()}
            </span>
            {hasDiscount && (
              <span className="text-xl text-muted-foreground line-through" data-testid="text-compare-price">
                Rs.{parseFloat(product.compareAtPrice!).toLocaleString()}
              </span>
            )}
          </div>

          {product.description && (
            <div>
              <h3 className="font-semibold mb-2">Description</h3>
              <p className="text-muted-foreground" data-testid="text-description">
                {product.description}
              </p>
            </div>
          )}

          <div>
            <h3 className="font-semibold mb-2">Stock Status</h3>
            {product.stock > 0 ? (
              <Badge variant="secondary" data-testid="badge-stock">
                {product.stock} in stock
              </Badge>
            ) : (
              <Badge variant="destructive" data-testid="badge-out-of-stock">
                Out of Stock
              </Badge>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Quantity</h3>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={product.stock === 0 || product.stock === null}
                  data-testid="button-decrease-quantity"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-12 text-center font-medium text-lg" data-testid="text-quantity">
                  {quantity}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(Math.min(product.stock ?? 0, quantity + 1))}
                  disabled={product.stock === 0 || product.stock === null}
                  data-testid="button-increase-quantity"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <Button
              size="lg"
              className="w-full"
              onClick={() => onAddToCart(product, quantity)}
              disabled={product.stock === 0}
              data-testid="button-add-to-cart"
            >
              <ShoppingCart className="w-5 h-5 mr-2" />
              {product.stock === 0 ? "Out of Stock" : "Add to Cart"}
            </Button>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="mb-16">
          <h2 className="text-3xl font-serif font-bold mb-8" data-testid="text-related-heading">
            You May Also Like
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {relatedProducts
              .filter((p) => p.id !== product.id)
              .slice(0, 4)
              .map((relatedProduct) => (
                <ProductCard
                  key={relatedProduct.id}
                  product={relatedProduct}
                  onAddToCart={onAddToCart}
                />
              ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-3xl font-serif font-bold mb-8" data-testid="text-reviews-heading">
          Customer Reviews
        </h2>

        {ratingData && ratingData.average > 0 && (
          <div className="flex items-center gap-4 mb-8">
            <StarRating rating={Math.round(ratingData.average)} />
            <span className="text-2xl font-semibold" data-testid="text-average-rating">
              {ratingData.average.toFixed(1)} out of 5
            </span>
            <span className="text-muted-foreground" data-testid="text-review-count">
              ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
            </span>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-8 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Write a Review</CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmitReview)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="customerName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Your Name</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            placeholder="Enter your name" 
                            data-testid="input-review-name"
                          />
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
                        <FormLabel>Your Email</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            type="email" 
                            placeholder="your@email.com" 
                            data-testid="input-review-email"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="rating"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Rating</FormLabel>
                        <FormControl>
                          <StarRating 
                            rating={field.value} 
                            onChange={field.onChange} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="comment"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Your Review</FormLabel>
                        <FormControl>
                          <Textarea 
                            {...field} 
                            placeholder="Share your thoughts about this product..." 
                            rows={4}
                            data-testid="input-review-comment"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button 
                    type="submit" 
                    className="w-full" 
                    disabled={submitReviewMutation.isPending}
                    data-testid="button-submit-review"
                  >
                    {submitReviewMutation.isPending ? "Submitting..." : "Submit Review"}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <h3 className="text-xl font-semibold mb-4">Recent Reviews</h3>
            {reviewsLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Card key={i}>
                    <CardContent className="p-4 space-y-2 animate-pulse">
                      <div className="h-4 bg-muted rounded w-3/4" />
                      <div className="h-4 bg-muted rounded w-1/2" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : reviews.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <p className="text-muted-foreground" data-testid="text-no-reviews">
                    No reviews yet. Be the first to review this product!
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {reviews.map((review) => (
                  <Card key={review.id} data-testid={`card-review-${review.id}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-semibold" data-testid={`text-review-name-${review.id}`}>
                            {review.customerName}
                          </p>
                          <StarRating rating={review.rating} />
                        </div>
                        <span className="text-sm text-muted-foreground" data-testid={`text-review-date-${review.id}`}>
                          {review.createdAt ? new Date(review.createdAt).toLocaleDateString() : ''}
                        </span>
                      </div>
                      <p className="text-muted-foreground" data-testid={`text-review-comment-${review.id}`}>
                        {review.comment}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
