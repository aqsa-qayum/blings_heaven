import { useQuery } from "@tanstack/react-query";
import { HeroCarousel } from "@/components/HeroCarousel";
import { ProductCard } from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import type { Product, Category, SiteSettings } from "@shared/schema";

interface HomeProps {
  onAddToCart: (product: Product) => void;
}

export default function Home({ onAddToCart }: HomeProps) {
  const { data: siteSettings } = useQuery<SiteSettings>({
    queryKey: ["/api/site-settings"],
  });

  const { data: featuredProducts = [] } = useQuery<Product[]>({
    queryKey: ["/api/products/featured"],
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const carouselImages = siteSettings?.carouselImages
    ? (Array.isArray(siteSettings.carouselImages) ? siteSettings.carouselImages : [])
    : [
        {
          url: "/api/placeholder/1920/800",
          title: "Welcome to Blings Heaven",
          subtitle: "Discover Our Exclusive Collection",
        },
      ];

  return (
    <div className="min-h-screen">
      {siteSettings?.promotionalBanner && (
        <div className="bg-primary text-primary-foreground text-center py-2 px-4 text-sm font-medium" data-testid="banner-promotional">
          {siteSettings.promotionalBanner}
        </div>
      )}

      <HeroCarousel images={carouselImages} />

      <div className="container mx-auto px-4 py-16">
        <section className="mb-16">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-serif font-bold mb-4" data-testid="text-categories-heading">
              Shop by Category
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Explore our curated collections
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {categories.filter(c => c.isActive).map((category) => (
              <Link
                key={category.id}
                href={`/products?category=${category.slug}`}
                className="group"
                data-testid={`link-category-${category.slug}`}
              >
                <div className="golden-border rounded-lg overflow-hidden hover-elevate active-elevate-2 transition-all">
                  <div className="aspect-square bg-muted relative overflow-hidden">
                    {category.imageUrl ? (
                      <img
                        src={category.imageUrl}
                        alt={category.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20">
                        <span className="text-4xl font-serif">{category.name[0]}</span>
                      </div>
                    )}
                  </div>
                  <div className="p-4 text-center">
                    <h3 className="font-serif font-semibold text-lg" data-testid={`text-category-${category.slug}`}>
                      {category.name}
                    </h3>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {featuredProducts.length > 0 && (
          <section>
            <div className="text-center mb-12">
              <h2 className="text-4xl md:text-5xl font-serif font-bold mb-4" data-testid="text-featured-heading">
                Featured Products
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Handpicked selections just for you
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {featuredProducts.slice(0, 8).map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAddToCart={onAddToCart}
                />
              ))}
            </div>

            <div className="text-center mt-12">
              <Button asChild size="lg" data-testid="button-view-all">
                <Link href="/products">
                  View All Products
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
