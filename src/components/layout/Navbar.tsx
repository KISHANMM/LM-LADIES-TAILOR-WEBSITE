import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, Phone } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const navLinks = [
  { label: "Home", path: "/" },
  { label: "Services", path: "/services" },
  { label: "Gallery", path: "/gallery" },
  { label: "About", path: "/about" },
  { label: "Contact", path: "/contact" },
];

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location]);

  return (
    <>
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          scrolled ? "glass shadow-elegant py-3" : "bg-transparent py-5"
        }`}
      >
        <div className="container mx-auto flex items-center justify-between px-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <span className="font-accent text-3xl text-secondary">LM</span>
            <div className="hidden sm:block">
              <p className="font-heading text-lg font-semibold leading-tight text-primary-foreground">
                L.M. Ladies Tailor
              </p>
              <p className="text-xs tracking-[0.2em] text-secondary opacity-80">
                LUXURY IN EVERY STITCH
              </p>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden items-center gap-8 lg:flex">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`font-body text-sm tracking-wide transition-colors hover:text-secondary ${
                  location.pathname === link.path
                    ? "text-secondary font-semibold"
                    : "text-primary-foreground/80"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Desktop CTA */}
          <div className="hidden items-center gap-4 lg:flex">
            <a
              href="tel:+919916562127"
              className="flex items-center gap-2 text-sm text-primary-foreground/80 transition-colors hover:text-secondary"
            >
              <Phone className="h-4 w-4" />
              +91 99165 62127
            </a>
            <Link
              to="/booking"
              className="btn-shimmer rounded-full px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-gold transition-transform hover:scale-105"
            >
              Book Now
            </Link>
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            aria-label="Open menu"
            className="p-1.5 text-primary-foreground lg:hidden"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-gradient-hero flex flex-col items-center justify-center overflow-y-auto px-4 py-16"
          >
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setMobileOpen(false)}
              className="absolute top-5 right-5 p-1.5 text-primary-foreground"
            >
              <X className="h-7 w-7" />
            </button>
            <div className="flex flex-col items-center gap-5 sm:gap-8">
              {navLinks.map((link, i) => (
                <motion.div
                  key={link.path}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                >
                  <Link
                    to={link.path}
                    className={`font-heading text-2xl sm:text-3xl transition-colors ${
                      location.pathname === link.path
                        ? "text-secondary"
                        : "text-primary-foreground/80 hover:text-secondary"
                    }`}
                  >
                    {link.label}
                  </Link>
                </motion.div>
              ))}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                <Link
                  to="/booking"
                  className="btn-shimmer mt-2 sm:mt-4 inline-block rounded-full px-6 py-2.5 sm:px-8 sm:py-3 text-base sm:text-lg font-semibold text-primary-foreground shadow-gold"
                >
                  Book Appointment
                </Link>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;
