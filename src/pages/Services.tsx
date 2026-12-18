import { Link } from "react-router-dom";
import { Scissors, Sparkles, Crown, Ruler, Gem, Heart, Phone, Calendar, ArrowRight, Home } from "lucide-react";

const allServices = [
  {
    icon: Sparkles,
    title: "Designer Blouse Stitching",
    price: "₹800 onwards",
    desc: "Custom patterns tailored to your style. We create every neckline, sleeve pattern, and back design with perfection. From simple elegance to elaborate designer pieces.",
    details: ["All neckline styles", "Custom patterns", "Premium finish", "3-5 day turnaround"],
  },
  {
    icon: Crown,
    title: "Bridal Blouse",
    price: "₹2,500 onwards",
    desc: "Your wedding day deserves perfection. Our bridal blouses feature intricate embellishments, heavy work, and flawless fitting for the most important day of your life.",
    details: ["Heavy embellishments", "Zardozi & Aari work", "Perfect fitting", "7-14 day turnaround"],
  },
  {
    icon: Scissors,
    title: "Salwar Suits",
    price: "₹1,200 onwards",
    desc: "From classic Churidar to trendy Plazo, we stitch all styles of salwar suits with precision. Every piece is crafted for comfort and elegance.",
    details: ["Churidar, Patiala, Plazo", "Custom measurements", "All styles available", "5-7 day turnaround"],
  },
  {
    icon: Ruler,
    title: "Alterations",
    price: "₹200 onwards",
    desc: "Expert alterations to make your existing garments fit like new. Whether it's resizing, hemming, or restructuring, we handle it all.",
    details: ["Resizing", "Hemming", "Restructuring", "1-3 day turnaround"],
  },
  {
    icon: Gem,
    title: "Custom Fittings",
    price: "₹500 onwards",
    desc: "Body-fitted precision stitching for garments that feel like they were made for you — because they were. Every curve, every contour, perfected.",
    details: ["Body-fitted precision", "Multiple fittings", "Any garment type", "3-5 day turnaround"],
  },
  {
    icon: Heart,
    title: "Embroidery Work",
    price: "₹1,500 onwards",
    desc: "Transform your garments with exquisite embroidery. Zardozi, Aari, Mirror work, and more — handcrafted by skilled artisans.",
    details: ["Zardozi embroidery", "Aari work", "Mirror work", "5-10 day turnaround"],
  },
  {
    icon: Home,
    title: "Home Appointment (Hubli)",
    price: "Visiting Charges Apply",
    desc: "Can't visit us? We'll come to you! Our team visits your home in Hubli for precise measurements and consultation (visiting charges apply). After stitching, we deliver your garments right to your doorstep — free of cost!",
    details: ["Home visit in Hubli", "Visiting charges apply", "Free delivery after stitching", "Confirmed via call"],
  },
];

const processSteps = [
  { num: "01", icon: Phone, title: "Book Consultation", desc: "Call or book online to schedule your visit" },
  { num: "02", icon: Ruler, title: "Take Measurements", desc: "Precise measurements for the perfect fit" },
  { num: "03", icon: Scissors, title: "Design & Stitch", desc: "Our artisans bring your vision to life" },
  { num: "04", icon: Sparkles, title: "Delivery & Fitting", desc: "Final fitting and adjustments if needed" },
];

const Services = () => {
  return (
    <main className="overflow-x-clip">
      {/* Hero */}
      <section className="bg-gradient-hero pt-28 pb-16 sm:pt-32 sm:pb-20">
        <div className="container mx-auto px-4 text-center">
          <p className="font-accent text-2xl text-secondary mb-2">Our Services</p>
          <h1 className="font-heading text-3xl sm:text-4xl md:text-6xl font-bold text-primary-foreground mb-4 leading-tight">
            Our Signature Services
          </h1>
          <p className="text-primary-foreground/70 max-w-lg mx-auto text-sm sm:text-base">
            Every service is delivered with the precision and luxury that defines L.M. Ladies Tailor
          </p>
        </div>
      </section>

      {/* Services Grid */}
      <section className="py-16 md:py-24 bg-background">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-6 md:gap-8">
            {allServices.map((service) => (
              <div
                key={service.title}
                className="group rounded-2xl border border-border bg-card p-5 sm:p-8 transition-all hover:shadow-gold hover:-translate-y-1"
              >
                <div className="flex flex-col sm:flex-row items-start gap-4">
                  <div className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-xl bg-maroon/10 text-maroon transition-colors group-hover:bg-maroon group-hover:text-primary-foreground">
                    <service.icon className="h-6 w-6 sm:h-7 sm:w-7" />
                  </div>
                  <div className="w-full min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-heading text-xl sm:text-2xl font-semibold text-foreground">
                        {service.title}
                      </h3>
                      <span className="rounded-full bg-secondary/20 px-3 py-1 text-xs sm:text-sm font-semibold text-secondary max-w-full">
                        {service.price}
                      </span>
                    </div>
                    <p className="text-sm sm:text-base text-muted-foreground mt-3 leading-relaxed">
                      {service.desc}
                    </p>
                    <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {service.details.map((d) => (
                        <li key={d} className="flex items-center gap-2 text-sm text-muted-foreground">
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-secondary" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                    <Link
                      to="/booking"
                      className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-maroon hover:text-gold-deep transition-colors"
                    >
                      Book This Service <ArrowRight className="h-4 w-4 shrink-0" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Process */}
      <section className="py-16 md:py-24 bg-gradient-blush">
        <div className="container mx-auto px-4">
          <div className="text-center mb-10 md:mb-16">
            <p className="font-accent text-2xl text-secondary mb-2">Our Process</p>
            <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-foreground">
              How It Works
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {processSteps.map((step) => (
              <div key={step.num} className="text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-gold text-primary-foreground shadow-gold">
                  <step.icon className="h-7 w-7" />
                </div>
                <p className="text-sm font-bold text-secondary mb-1">Step {step.num}</p>
                <h3 className="font-heading text-xl font-semibold text-foreground mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 md:py-20 bg-maroon-dark text-center">
        <div className="container mx-auto px-4">
          <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl font-bold text-primary-foreground mb-6">
            Ready to Get Started?
          </h2>
          <Link
            to="/booking"
            className="inline-flex items-center justify-center gap-2 btn-shimmer rounded-full px-6 py-3.5 sm:px-10 sm:py-4 font-semibold text-primary-foreground shadow-gold transition-transform hover:scale-105 text-sm sm:text-lg max-w-full"
          >
            <Calendar className="h-5 w-5 shrink-0" /> Book Your Appointment
          </Link>
        </div>
      </section>
    </main>
  );
};

export default Services;
