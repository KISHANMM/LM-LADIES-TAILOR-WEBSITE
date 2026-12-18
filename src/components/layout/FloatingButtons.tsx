import { Phone, ArrowUp, MessageCircle } from "lucide-react";
import { useState, useEffect } from "react";

const FloatingButtons = () => {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => setShowTop(window.scrollY > 300);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      {/* WhatsApp Button */}
      <a
        href="https://wa.me/919916562127?text=Hi!%20I'd%20like%20to%20book%20an%20appointment%20at%20L.M.%20Ladies%20Tailor"
        target="_blank"
        rel="noopener noreferrer"
        className="pulse-ring fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-[#25D366] shadow-lg transition-transform hover:scale-110"
        aria-label="Chat on WhatsApp"
      >
        <MessageCircle className="h-5 w-5 sm:h-6 sm:w-6 text-primary-foreground" fill="currentColor" />
      </a>

      {/* Call Button - Mobile Only */}
      <a
        href="tel:+919916562127"
        className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-50 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-maroon shadow-lg transition-transform hover:scale-110 md:hidden"
        aria-label="Call now"
      >
        <Phone className="h-5 w-5 text-primary-foreground" />
      </a>

      {/* Back to Top */}
      {showTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-20 right-5 sm:bottom-24 sm:right-8 z-50 flex h-10 w-10 items-center justify-center rounded-full bg-secondary shadow-gold transition-all hover:scale-110"
          aria-label="Back to top"
        >
          <ArrowUp className="h-4 w-4 text-secondary-foreground" />
        </button>
      )}
    </>
  );
};

export default FloatingButtons;
