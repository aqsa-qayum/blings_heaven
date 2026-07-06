import { Card, CardContent } from "@/components/ui/card";
import { Heart, Star, Shield, Gift } from "lucide-react";

export default function About() {
  const values = [
    {
      icon: Heart,
      title: "Customer First",
      description: "Your satisfaction is our top priority. We go above and beyond to ensure every purchase delights you.",
    },
    {
      icon: Star,
      title: "Excellence",
      description: "We deliver excellence with every interaction, from browsing to unboxing your perfect piece.",
    },
    {
      icon: Shield,
      title: "Trust & Quality",
      description: "Every piece in our collection is carefully curated to meet our high standards of quality.",
    },
    {
      icon: Gift,
      title: "Perfect Gifts",
      description: "Whether treating yourself or searching for the perfect gift, we have something special for everyone.",
    },
  ];

  return (
    <div>
      <section className="bg-gradient-to-br from-primary/5 via-background to-primary/10 py-8 md:py-12">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-3xl md:text-4xl font-serif font-bold mb-4" data-testid="text-about-heading">
              About <span className="text-primary">Bling Heaven</span>
            </h1>
            <div className="w-20 h-1 bg-gradient-to-r from-primary/50 via-primary to-primary/50 mx-auto mb-4 rounded-full" />
            <p className="text-base md:text-lg text-muted-foreground leading-relaxed" data-testid="text-about-intro">
              At the heart of Bling Heaven lies a deep-rooted commitment to our customers. Your satisfaction is our top priority, and we go above and beyond to ensure that every purchase leaves you feeling delighted and inspired.
            </p>
          </div>
        </div>
      </section>

      <section className="py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-serif font-bold mb-2">Our Promise</h2>
              <p className="text-muted-foreground text-sm max-w-2xl mx-auto">
                Whether you're treating yourself or searching for the perfect gift, you can trust Bling Heaven to deliver excellence with every interaction.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {values.map((value, index) => (
                <Card key={index} className="border-0 shadow-md hover:shadow-lg transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <value.icon className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold mb-1">{value.title}</h3>
                        <p className="text-muted-foreground text-sm">{value.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-muted/50 py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-2xl font-serif font-bold mb-4">Why Choose Us?</h2>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl md:text-3xl font-bold text-primary mb-1">100%</div>
                <p className="text-muted-foreground text-sm">Quality Assured</p>
              </div>
              <div className="text-center">
                <div className="text-2xl md:text-3xl font-bold text-primary mb-1">24/7</div>
                <p className="text-muted-foreground text-sm">Customer Support</p>
              </div>
              <div className="text-center">
                <div className="text-2xl md:text-3xl font-bold text-primary mb-1">Fast</div>
                <p className="text-muted-foreground text-sm">Nationwide Delivery</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-8">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-2xl font-serif font-bold mb-3">Join Our Journey</h2>
          <p className="text-muted-foreground text-sm max-w-2xl mx-auto mb-4">
            We invite you to explore our collection and experience the Bling Heaven difference. Every piece tells a story, and we can't wait to be part of yours.
          </p>
          <a
            href="/products"
            className="inline-flex items-center justify-center rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
            data-testid="link-shop-now"
          >
            Explore Our Collection
          </a>
        </div>
      </section>
    </div>
  );
}
