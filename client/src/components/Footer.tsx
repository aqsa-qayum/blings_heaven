import { Link } from "wouter";
import { Facebook, Instagram, MessageCircle } from "lucide-react";

interface FooterProps {
  siteName: string;
  contactEmail?: string | null;
  contactPhone?: string | null;
  whatsappNumber?: string | null;
}

export function Footer({ siteName, contactEmail, contactPhone, whatsappNumber }: FooterProps) {
  return (
    <footer className="bg-muted border-t mt-16">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <h3 className="font-serif font-bold text-xl mb-4" data-testid="text-footer-brand">
              {siteName}
            </h3>
            <p className="text-sm text-muted-foreground">
              Your destination for elegant and beautiful accessories.
            </p>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/products" className="text-muted-foreground hover:text-primary transition-colors" data-testid="link-footer-products">
                  All Products
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-muted-foreground hover:text-primary transition-colors" data-testid="link-footer-about">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-muted-foreground hover:text-primary transition-colors" data-testid="link-footer-contact">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Contact</h4>
            <ul className="space-y-2 text-sm">
              {contactEmail && (
                <li data-testid="text-footer-email">
                  <a 
                    href={`mailto:${contactEmail}`} 
                    className="text-muted-foreground hover:text-primary transition-colors"
                  >
                    {contactEmail}
                  </a>
                </li>
              )}
              {contactPhone && (
                <li data-testid="text-footer-phone">
                  <a 
                    href={`tel:${contactPhone}`} 
                    className="text-muted-foreground hover:text-primary transition-colors"
                  >
                    {contactPhone}
                  </a>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Follow Us</h4>
            <div className="flex gap-3">
              <a
                href="https://www.facebook.com/share/17WrgDknZZ/?mibextid=wwXIfr"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full bg-primary/10 hover:bg-primary hover:text-primary-foreground transition-colors flex items-center justify-center"
                data-testid="link-facebook"
              >
                <Facebook className="w-5 h-5" />
              </a>
              <a
                href="https://www.instagram.com/bling_heaven12?igsh=ZHd2bWNtbHdjZ3l3"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full bg-primary/10 hover:bg-primary hover:text-primary-foreground transition-colors flex items-center justify-center"
                data-testid="link-instagram"
              >
                <Instagram className="w-5 h-5" />
              </a>
              {whatsappNumber && (
                <a
                  href={`https://wa.me/${whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-primary/10 hover:bg-primary hover:text-primary-foreground transition-colors flex items-center justify-center"
                  data-testid="link-whatsapp"
                >
                  <MessageCircle className="w-5 h-5" />
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="border-t mt-8 pt-8 text-center text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} {siteName}. All rights reserved.</p>
          <div className="flex justify-center gap-4 mt-2 text-xs">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10">
              <span className="w-2 h-2 rounded-full bg-green-500"></span>
              Secure Payment
            </span>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10">
              <span className="w-2 h-2 rounded-full bg-green-500"></span>
              Authentic Products
            </span>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10">
              <span className="w-2 h-2 rounded-full bg-green-500"></span>
              Fast Delivery
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
