import { Link } from "wouter";
import { ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Product } from "@shared/schema";

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
}

export function ProductCard({ product, onAddToCart }: ProductCardProps) {
  const hasDiscount =
    product.compareAtPrice &&
    parseFloat(product.compareAtPrice) > parseFloat(product.price);

  const discountPercentage = hasDiscount
    ? Math.round(
        ((parseFloat(product.compareAtPrice!) - parseFloat(product.price)) /
          parseFloat(product.compareAtPrice!)) *
          100
      )
    : 0;

  const mainImage =
    product.images && product.images.length > 0
      ? product.images[0]
      : "/api/placeholder/400/400";

  return (
    <div className="product-card group border rounded-md overflow-hidden bg-white shadow-sm" data-testid={`card-product-${product.id}`}>
      {/* Product Image */}
      <Link href={`/product/${product.slug}`}>
        <div className="relative aspect-square overflow-hidden bg-muted">
          <img
            src={mainImage}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
            data-testid={`img-product-${product.id}`}
          />
          {hasDiscount && (
            <Badge
              variant="destructive"
              className="absolute top-2 right-2 font-semibold"
              data-testid={`badge-discount-${product.id}`}
            >
              {discountPercentage}% OFF
            </Badge>
          )}
          {product.stock === 0 && (
            <Badge
              variant="secondary"
              className="absolute top-2 left-2"
              data-testid={`badge-stock-${product.id}`}
            >
              Out of Stock
            </Badge>
          )}
        </div>
      </Link>

      {/* Product Details */}
      <div className="p-4 space-y-2">
        <Link href={`/product/${product.slug}`}>
          <h3
            className="font-serif font-semibold text-lg line-clamp-2 hover:text-primary transition-colors"
            data-testid={`text-name-${product.id}`}
          >
            {product.name}
          </h3>
        </Link>

        {/* Price Section */}
        <div className="flex flex-wrap items-baseline gap-2">
          <span
            className="text-xl sm:text-2xl font-bold text-primary font-sans break-words"
            data-testid={`text-price-${product.id}`}
          >
            Rs.{parseFloat(product.price).toLocaleString()}
          </span>
          {hasDiscount && (
            <span
              className="text-sm text-muted-foreground line-through break-words"
              data-testid={`text-compare-price-${product.id}`}
            >
              Rs.{parseFloat(product.compareAtPrice!).toLocaleString()}
            </span>
          )}
        </div>

        {/* Add to Cart Button */}
        <Button
          onClick={() => onAddToCart(product)}
          disabled={product.stock === 0}
          className="w-full mt-2"
          data-testid={`button-add-cart-${product.id}`}
        >
          <ShoppingCart className="w-4 h-4 mr-2" />
          {product.stock === 0 ? "Out of Stock" : "Add to Cart"}
        </Button>
      </div>
    </div>
  );
}
