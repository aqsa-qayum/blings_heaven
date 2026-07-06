import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mail, Phone, Clock, Facebook, Instagram } from "lucide-react";
import { trackMetaEvent } from "@/lib/metaPixel";

export default function Contact() {
  const contactInfo = [
    {
      icon: Mail,
      title: "Email Us",
      value: "blingheaven66@gmail.com",
      href: "mailto:blingheaven66@gmail.com",
      description: "Send us an email anytime",
    },
    {
      icon: Phone,
      title: "Call Us",
      value: "0332-0324812",
      href: "tel:+923320324812",
      description: "Available for your queries",
    },
  ];

  const socialLinks = [
    {
      icon: Instagram,
      name: "Instagram",
      handle: "@bling_heaven12",
      href: "https://www.instagram.com/bling_heaven12?igsh=ZHd2bWNtbHdjZ3l3",
      color: "bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400",
    },
    {
      icon: Facebook,
      name: "Facebook",
      handle: "Bling Heaven",
      href: "https://www.facebook.com/share/17WrgDknZZ/?mibextid=wwXIfr",
      color: "bg-blue-600",
    },
  ];

  return (
    <div>
      <section className="bg-gradient-to-br from-primary/5 via-background to-primary/10 py-8 md:py-10">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-3xl md:text-4xl font-serif font-bold mb-3" data-testid="text-contact-heading">
              Get In <span className="text-primary">Touch</span>
            </h1>
            <div className="w-20 h-1 bg-gradient-to-r from-primary/50 via-primary to-primary/50 mx-auto mb-4 rounded-full" />
            <p className="text-base md:text-lg text-muted-foreground leading-relaxed">
              We'd love to hear from you! Whether you have questions about our products, need assistance with an order, or just want to say hello, we're here to help.
            </p>
          </div>
        </div>
      </section>

      <section className="py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              {contactInfo.map((info, index) => (
                <Card key={index} className="border-0 shadow-md hover:shadow-lg transition-shadow">
                  <CardContent className="p-4">
                    <a
                      href={info.href}
                      className="flex items-start gap-3 group"
                      onClick={() => trackMetaEvent("Lead")}
                    >
                      <div className="w-12 h-12 rounded-full bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center flex-shrink-0 transition-colors">
                        <info.icon className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold mb-0.5">{info.title}</h3>
                        <p className="text-primary font-medium text-sm mb-0.5" data-testid={`text-${info.title.toLowerCase().replace(' ', '-')}`}>
                          {info.value}
                        </p>
                        <p className="text-muted-foreground text-xs">{info.description}</p>
                      </div>
                    </a>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="text-center mb-4">
              <h2 className="text-xl font-serif font-bold mb-2">Connect With Us</h2>
              <p className="text-muted-foreground text-sm">Follow us on social media for updates and exclusive offers!</p>
            </div>

            <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
              {socialLinks.map((social, index) => (
                <a
                  key={index}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                  onClick={() => trackMetaEvent("Lead")}
                  data-testid={`link-${social.name.toLowerCase()}`}
                >
                  <Card className="border-0 shadow-md hover:shadow-lg transition-all hover:-translate-y-1">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full ${social.color} flex items-center justify-center flex-shrink-0`}>
                          <social.icon className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-sm">{social.name}</h3>
                          <p className="text-muted-foreground text-xs">{social.handle}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-muted/50 py-6">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto">
            <Card className="border-0 shadow-lg">
              <CardHeader className="text-center pb-2 pt-4">
                <CardTitle className="text-xl font-serif">Business Hours</CardTitle>
              </CardHeader>
              <CardContent className="pb-4">
                <div className="flex items-center justify-center gap-2 mb-4">
                  <Clock className="w-4 h-4 text-primary" />
                  <span className="text-muted-foreground text-sm">We're here when you need us</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="p-3 bg-muted/50 rounded-lg">
                    <p className="font-semibold text-sm mb-0.5">Monday - Saturday</p>
                    <p className="text-muted-foreground text-xs">10:00 AM - 8:00 PM</p>
                  </div>
                  <div className="p-3 bg-muted/50 rounded-lg">
                    <p className="font-semibold text-sm mb-0.5">Sunday</p>
                    <p className="text-muted-foreground text-xs">12:00 PM - 6:00 PM</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <section className="py-6">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-xl font-serif font-bold mb-2">Quick Response Guaranteed</h2>
          <p className="text-muted-foreground text-sm max-w-xl mx-auto">
            We aim to respond to all inquiries within 24 hours. For urgent matters, please call us directly.
          </p>
        </div>
      </section>
    </div>
  );
}
