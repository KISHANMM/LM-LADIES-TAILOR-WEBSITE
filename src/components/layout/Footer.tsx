import { Link } from "react-router-dom";
import { Phone, MapPin, Clock, Instagram, Facebook, Youtube } from "lucide-react";

const Footer = () => {
  return (
    <footer className="bg-maroon-dark text-primary-foreground">
      {/* Main Footer */}
      <div className="container mx-auto px-4 py-16">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <h3 className="font-accent text-4xl text-secondary mb-4">LM</h3>
            <p className="font-heading text-xl font-semibold mb-2">L.M. Ladies Tailor</p>
            <p className="text-sm text-primary-foreground/70 leading-relaxed">
              We don't just stitch garments — we craft confidence, one perfect stitch at a time.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-heading text-lg font-semibold mb-6 text-secondary">Quick Links</h4>
            <ul className="space-y-3">
              {[
                { label: "Home", path: "/" },
                { label: "Services", path: "/services" },
                { label: "Gallery", path: "/gallery" },
                { label: "About Us", path: "/about" },
                { label: "Book Appointment", path: "/booking" },
                { label: "Contact", path: "/contact" },
              ].map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-sm text-primary-foreground/70 transition-colors hover:text-secondary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h4 className="font-heading text-lg font-semibold mb-6 text-secondary">Contact Us</h4>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                <p className="text-sm text-primary-foreground/70">
                  Near Ganesh Temple, Dajiban Peth, Kamaripeth, New Hubli, Hubballi, Karnataka 580028
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-secondary" />
                <a href="tel:+919916562127" className="text-sm text-primary-foreground/70 hover:text-secondary">
                  +91 99165 62127
                </a>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                <div className="text-sm text-primary-foreground/70">
                  <p>Mon–Sat: 11:00 AM – 9:00 PM</p>
                  <p>Sun: 11:00 AM – 2:00 PM</p>
                </div>
              </div>
            </div>
          </div>

          {/* Social */}
          <div>
            <h4 className="font-heading text-lg font-semibold mb-6 text-secondary">Follow Us</h4>
            <div className="flex gap-4">
              {[
                { icon: Instagram, label: "Instagram", href: "https://www.instagram.com/lm.ladies_tailor/?hl=en" },
                { icon: Facebook, label: "Facebook", href: "https://www.facebook.com/lata.magaji" },
                { icon: Youtube, label: "YouTube", href: "#" },
              ].map(({ icon: Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-primary-foreground/20 text-primary-foreground/70 transition-all hover:border-secondary hover:text-secondary hover:scale-110"
                  aria-label={label}
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
            <div className="mt-6">
              <div className="flex items-center gap-1 text-secondary">
                {"★★★★★".split("").map((s, i) => (
                  <span key={i} className="text-lg">{s}</span>
                ))}
              </div>
              <p className="text-sm text-primary-foreground/70 mt-1">5.0 Rating · 110+ Google Reviews</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-primary-foreground/10">
        <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row">
          <p className="text-xs text-primary-foreground/50">
            © 2025 L.M. Ladies Tailor. All rights reserved.
          </p>
          <p className="text-xs text-primary-foreground/50">
            Made with ❤️ in Hubli, Karnataka
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
