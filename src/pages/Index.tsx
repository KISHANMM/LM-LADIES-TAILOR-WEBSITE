import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Calendar, Phone, Image, Star, ChevronDown } from "lucide-react";
import heroBg from "@/assets/hero-bridal.jpg";
import bridalBg from "@/assets/bridal-spotlight.jpg";
import aboutImg from "@/assets/about-studio.jpg";
import { useInView, useCountUp } from "@/hooks/useAnimations";
import {
  Scissors,
  Sparkles,
  Ruler,
  Clock,
  Crown,
  Gem,
  Heart,
  Home,
  Truck,
} from "lucide-react";

/* ─── Hero Section ─── */
const Hero = () => (
  <section className="relative min-h-[100svh] flex items-center justify-center overflow-hidden pt-24 pb-20 sm:pt-28 sm:pb-24">
    <div
      className="absolute inset-0 bg-cover bg-center"
      style={{ backgroundImage: `url(${heroBg})` }}
    />
    <div className="absolute inset-0 bg-gradient-to-b from-midnight/80 via-maroon-dark/70 to-midnight/90" />
    <div className="relative z-10 container mx-auto px-4 text-center">
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="font-accent text-2xl sm:text-3xl md:text-4xl text-secondary mb-3 sm:mb-4"
      >
        L.M. Ladies Tailor
      </motion.p>
      <motion.h1
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="font-heading text-4xl sm:text-5xl md:text-7xl lg:text-8xl font-bold text-primary-foreground mb-4 sm:mb-6 leading-tight break-words"
      >
        Luxury in Every Stitch
      </motion.h1>
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="text-primary-foreground/80 max-w-2xl mx-auto mb-8 sm:mb-10 text-base sm:text-lg"
      >
        4.9 Rated Ladies Tailoring Boutique in Hubli — Where Every Thread Tells a Story
      </motion.p>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 w-full max-w-xs sm:max-w-none mx-auto"
      >
        <Link
          to="/booking"
          className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-full bg-maroon px-6 sm:px-8 py-3 sm:py-3.5 text-sm sm:text-base font-semibold text-primary-foreground shadow-maroon transition-transform hover:scale-105"
        >
          <Calendar className="h-4 w-4 shrink-0" /> Book Appointment
        </Link>
        <a
          href="tel:+919916562127"
          className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-full border-2 border-secondary px-6 sm:px-8 py-3 text-sm sm:text-base font-semibold text-secondary transition-all hover:bg-secondary hover:text-secondary-foreground"
        >
          <Phone className="h-4 w-4 shrink-0" /> Call Now
        </a>
        <Link
          to="/gallery"
          className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-full border border-primary-foreground/30 px-6 sm:px-8 py-3 text-sm sm:text-base text-primary-foreground/80 transition-all hover:border-secondary hover:text-secondary"
        >
          <Image className="h-4 w-4 shrink-0" /> View Gallery
        </Link>
      </motion.div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="mt-8 sm:mt-12 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:text-sm text-primary-foreground/60"
      >
        <span className="flex items-center gap-1">
          <Star className="h-4 w-4 text-secondary shrink-0" fill="currentColor" /> 4.9 Google Rating
        </span>
        <span className="hidden sm:inline">•</span>
        <span className="hidden sm:inline">160+ Happy Customers</span>
        <span className="hidden sm:inline">•</span>
        <span className="hidden sm:inline">14+ Years Experience</span>
      </motion.div>
    </div>
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 1.5, repeat: Infinity, repeatType: "reverse", duration: 1.5 }}
      className="absolute bottom-4 sm:bottom-8 left-1/2 -translate-x-1/2"
    >
      <ChevronDown className="h-6 w-6 text-secondary" />
    </motion.div>
  </section>
);

/* ─── Stats Counter ─── */
const StatItem = ({ end, suffix, label }: { end: number; suffix: string; label: string }) => {
  const { ref, inView } = useInView();
  const count = useCountUp(end, 2000, inView);
  return (
    <div ref={ref} className="text-center min-w-0">
      <p className="font-heading text-2xl sm:text-4xl md:text-5xl font-bold text-maroon">
        {count}{suffix}
      </p>
      <p className="text-xs sm:text-sm text-muted-foreground mt-1 sm:mt-2 leading-tight">{label}</p>
    </div>
  );
};

/* ─── About Strip ─── */
const AboutStrip = () => {
  const { ref, inView } = useInView();
  return (
    <section className="py-16 md:py-24 bg-background overflow-x-hidden">
      <div ref={ref} className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-8 md:gap-12 lg:gap-16 items-center">
          <div className={`transition-all duration-700 ${inView ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-10"}`}>
            <img
              src={aboutImg}
              alt="L.M. Ladies Tailor studio"
              className="rounded-2xl shadow-elegant w-full object-cover aspect-[4/3]"
              loading="lazy"
            />
          </div>
          <div className={`min-w-0 transition-all duration-700 delay-200 ${inView ? "opacity-100 translate-x-0" : "opacity-0 translate-x-10"}`}>
            <p className="font-accent text-2xl text-secondary mb-2">Our Story</p>
            <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-4 sm:mb-6">
              Crafting Confidence Since 2012
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-8 text-sm sm:text-base">
              At L.M. Ladies Tailor, we believe every woman deserves garments that fit perfectly
              and make her feel extraordinary. With over 14 years of dedication to the art of
              tailoring, we've become Hubli's most trusted name in luxury ladies' fashion.
            </p>
            <div className="grid grid-cols-3 gap-2 sm:gap-6 md:gap-8 mb-8">
              <StatItem end={4000} suffix="+" label="Outfits Crafted" />
              <StatItem end={160} suffix="+" label="Google Reviews" />
              <StatItem end={14} suffix="+" label="Years Excellence" />
            </div>
            <Link
              to="/about"
              className="inline-flex items-center gap-2 text-maroon font-semibold hover:text-gold-deep transition-colors"
            >
              Read Our Story →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

/* ─── Services Preview ─── */
const services = [
  { icon: Sparkles, title: "Designer Blouse", desc: "Custom patterns, all necklines, perfect fit", slug: "designer-blouse" },
  { icon: Crown, title: "Bridal Blouse", desc: "Heavy work, embellishments, wedding-ready", slug: "bridal-blouse" },
  { icon: Scissors, title: "Salwar Suits", desc: "Churidar, Patiala, Plazo & more styles", slug: "salwar-suits" },
  { icon: Ruler, title: "Alterations", desc: "Expert alterations for the perfect fit", slug: "alterations" },
  { icon: Gem, title: "Custom Fittings", desc: "Body-fitted precision stitching", slug: "custom-fittings" },
  { icon: Heart, title: "Embroidery Work", desc: "Zardozi, Aari, Mirror work & more", slug: "embroidery" },
];

const ServicesPreview = () => {
  const { ref, inView } = useInView();
  return (
    <section className="py-16 md:py-24 bg-gradient-blush">
      <div ref={ref} className="container mx-auto px-4">
        <div className="text-center mb-10 md:mb-16">
          <p className="font-accent text-2xl text-secondary mb-2">What We Offer</p>
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-foreground">
            Our Craft, Your Confidence
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service, i) => (
            <div
              key={service.slug}
              className={`group rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm transition-all duration-500 hover:shadow-gold hover:-translate-y-1 ${inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
                }`}
              style={{ transitionDelay: `${i * 100}ms` }}
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-maroon/10 text-maroon transition-colors group-hover:bg-maroon group-hover:text-primary-foreground">
                <service.icon className="h-6 w-6" />
              </div>
              <h3 className="font-heading text-xl font-semibold text-foreground mb-2">
                {service.title}
              </h3>
              <p className="text-sm text-muted-foreground mb-4">{service.desc}</p>
              <Link
                to={`/services`}
                className="text-sm font-semibold text-maroon hover:text-gold-deep transition-colors"
              >
                Explore →
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

/* ─── Bridal Spotlight ─── */
const BridalSpotlight = () => (
  <section
    className="relative py-20 md:py-32 bg-cover bg-center bg-scroll md:bg-fixed overflow-hidden"
    style={{ backgroundImage: `url(${bridalBg})` }}
  >
    <div className="absolute inset-0 bg-midnight/70" />
    <div className="relative z-10 container mx-auto px-4 text-center">
      <p className="font-accent text-2xl sm:text-3xl text-secondary mb-3 sm:mb-4">Bridal Collection</p>
      <h2 className="font-heading text-3xl sm:text-4xl md:text-6xl font-bold text-primary-foreground mb-4 sm:mb-6 max-w-3xl mx-auto leading-tight">
        Bridal Blouses That Tell Your Story
      </h2>
      <p className="text-primary-foreground/70 max-w-xl mx-auto mb-8 sm:mb-10 text-base sm:text-lg">
        Every bride deserves perfection. Our master artisans create one-of-a-kind
        bridal blouses with intricate handwork, premium fabrics, and timeless designs.
      </p>
      <Link
        to="/gallery?album=bridal"
        className="inline-flex items-center justify-center gap-2 btn-shimmer rounded-full px-6 py-3.5 sm:px-10 sm:py-4 font-semibold text-primary-foreground shadow-gold transition-transform hover:scale-105 text-sm sm:text-lg max-w-full"
      >
        Explore Bridal Collection →
      </Link>
    </div>
  </section>
);

/* ─── Why Choose Us ─── */
const usps = [
  { icon: Crown, title: "Master Craftsmanship", desc: "14+ years of perfecting the art of tailoring with meticulous attention to detail." },
  { icon: Ruler, title: "Perfect Fit Guarantee", desc: "Every garment is measured, fitted, and adjusted until it's absolutely perfect." },
  { icon: Gem, title: "Premium Fabrics Only", desc: "We work with only the finest fabrics sourced from trusted textile houses." },
  { icon: Clock, title: "On-Time Delivery", desc: "We respect your time. Your garments are ready when promised, every time." },
];

const WhyChooseUs = () => {
  const { ref, inView } = useInView();
  return (
    <section className="py-16 md:py-24 bg-background">
      <div ref={ref} className="container mx-auto px-4">
        <div className="text-center mb-10 md:mb-16">
          <p className="font-accent text-2xl text-secondary mb-2">Why Us</p>
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-foreground">
            Why Choose L.M. Ladies Tailor
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {usps.map((usp, i) => (
            <div
              key={usp.title}
              className={`text-center transition-all duration-600 ${inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
                }`}
              style={{ transitionDelay: `${i * 150}ms` }}
            >
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-gold shadow-gold text-primary-foreground">
                <usp.icon className="h-7 w-7" />
              </div>
              <h3 className="font-heading text-xl font-semibold text-foreground mb-2">{usp.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{usp.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

/* ─── Home Appointment Section ─── */
const HomeAppointment = () => {
  const { ref, inView } = useInView();
  return (
    <section className="py-16 md:py-24 bg-gradient-blush overflow-x-hidden">
      <div ref={ref} className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-8 md:gap-12 items-center">
          <div className={`min-w-0 transition-all duration-700 ${inView ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-10"}`}>
            <p className="font-accent text-2xl text-secondary mb-2">Doorstep Service</p>
            <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-4 sm:mb-6">
              We Come to Your Home
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-8 text-sm sm:text-base">
              No time to visit our shop? No worries! We offer home appointments within Hubli.
              Our expert tailors will visit your home, take precise measurements, and once your
              garments are stitched, we deliver them right to your doorstep — absolutely free!
            </p>
            <div className="space-y-4 mb-8">
              {[
                { icon: Home, title: "Home Visit", desc: "We come to your place in Hubli for measurements — visiting charges apply" },
                { icon: Ruler, title: "Confirmed via Call", desc: "Our team will call to confirm your appointment and discuss your requirements" },
                { icon: Truck, title: "Free Doorstep Delivery", desc: "After stitching, your garments are delivered to your doorstep at no extra cost" },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-maroon/10 text-maroon">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-foreground">{item.title}</p>
                    <p className="text-sm text-muted-foreground">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link
              to="/booking"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 btn-shimmer rounded-full px-6 sm:px-8 py-3.5 font-semibold text-primary-foreground shadow-gold transition-transform hover:scale-105 text-sm sm:text-base max-w-full"
            >
              <Home className="h-4 w-4 shrink-0" /> Book Home Appointment
            </Link>
          </div>
          <div className={`min-w-0 transition-all duration-700 delay-200 ${inView ? "opacity-100 translate-x-0" : "opacity-0 translate-x-10"}`}>
            <div className="rounded-2xl bg-card border border-border p-5 sm:p-8 shadow-elegant">
              <div className="text-center mb-6">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-gold text-primary-foreground shadow-gold">
                  <Home className="h-7 w-7" />
                </div>
                <h3 className="font-heading text-2xl font-bold text-foreground">Available in Hubli</h3>
                <p className="text-sm text-muted-foreground mt-1">Within city limits</p>
              </div>
              <div className="space-y-3 sm:space-y-4 text-xs sm:text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-maroon/5 px-3.5 sm:px-4 py-3">
                  <span className="text-muted-foreground">Service Area</span>
                  <span className="font-semibold text-foreground">All of Hubli City</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-maroon/5 px-3.5 sm:px-4 py-3">
                  <span className="text-muted-foreground">Home Visit Fee</span>
                  <span className="font-semibold text-foreground">Visiting Charges Apply</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-maroon/5 px-3.5 sm:px-4 py-3">
                  <span className="text-muted-foreground">Delivery After Stitching</span>
                  <span className="font-semibold text-green-600">Free ✓</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-maroon/5 px-3.5 sm:px-4 py-3">
                  <span className="text-muted-foreground">Confirmation</span>
                  <span className="font-semibold text-foreground">Via Phone Call</span>
                </div>
              </div>
              <p className="mt-4 text-xs text-muted-foreground text-center">Visit charges confirmed during booking call</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

/* ─── Testimonials ─── */
const testimonials = [
  { name: "Bhargavi Naik", text: "I got 3 of my blouses got stitched here, all 3 fits perfectly fine. The ari work is exactly what I wanted. Very happy with the service.", rating: 5 },
  { name: "Suhas Savant", text: "Very neat professional work I loved the stitching, fitting, at so affordable price. I recommend every bride everyone to visit this shop and get best designer blouse from lata akka.", rating: 5 },
  { name: "Poornima S Sidnal", text: "Excellent in blouse stitching, I got from this shop, it's adjustable as our comfortable, workers are well in cooperating with customers, thank you.", rating: 5 },
  { name: "Bharati Budihal", text: "Best stitching excellent service and amazing work ❤️ I loved the way they treat customers, very humble and also a reasonable price. I felt worth for their work. Thank you Ma'am and I loved it!", rating: 5 },
  { name: "Miran", text: "Excellent stitching quality and prompt, on-time delivery! Very happy with the perfect fitting and neat finishing from LM Ladies Tailor. Highly recommended.", rating: 5 },
  { name: "Yashika Suresh", text: "Had a wonderful experience with her! ❤️ The tailor aunty is such a sweet, kind, and humble person. She understands exactly what we want and puts so much care and effort into her work. Her stitching skills are truly amazing, with perfect fitting, neat finishing, and beautiful attention to every little detail. She is very patient, friendly, and makes sure everything turns out just the way we imagined. Her dedication and passion towards her work are clearly visible. I’m extremely happy with my blouse and the overall experience. Thank you, aunty, for your beautiful work and kindness! Highly recommended! ❤️✨ The blouse what she has stitched is so beautiful, very well fitting, beautiful design — the tailor aunty designs all types of Lehenga and blouse designs.", rating: 5 },
  { name: "Anagharani Mamledesai", text: "The work of her is very fantabulous and very friendly with customers ..thank you so much 😊 It's a go to tailor for sure 👍🏻😍.", rating: 5 },
  { name: "Divya Maladkar", text: "Had a wonderful experience at LM Ladies Tailor! Lata Aunty was extremely friendly, patient, and knowledgeable. She took the time to explain different designs, suggest the best options, and understand exactly what I wanted. The final stitching and finishing were excellent, and the outcome was exactly as desired. Truly appreciate her dedication, creativity, and attention to detail. Highly recommended for anyone looking for quality tailoring and beautiful designs. Will definitely visit again! ❤️", rating: 5 },
  { name: "Tejaswini Barker", text: "Very good stitching and designs.", rating: 5 },
  { name: "Pinky Pawar", text: "Very good stitching with reasonable pricing.", rating: 5 },
  { name: "Amrutha M Vernekar", text: "Good design perfect stitching.", rating: 5 },
];

const Testimonials = () => (
  <section className="py-16 md:py-24 bg-maroon-dark overflow-hidden">
    <div className="container mx-auto px-4">
      <div className="text-center mb-10 md:mb-16">
        <p className="font-accent text-2xl text-secondary mb-2">Testimonials</p>
        <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-primary-foreground">
          What Our Clients Say
        </h2>
      </div>
    </div>
    <div className="relative w-full overflow-hidden">
      <div className="flex w-max gap-4 sm:gap-6 px-4 animate-marquee-rtl">
        {[...testimonials, ...testimonials].map((t, i) => (
          <div
            key={`${t.name}-${i}`}
            className="w-[270px] sm:w-[320px] md:w-[350px] h-[270px] shrink-0 flex flex-col justify-between rounded-2xl border border-primary-foreground/10 bg-primary-foreground/5 p-5 sm:p-6 backdrop-blur-sm"
          >
            <div className="flex flex-col min-h-0 flex-1">
              <div className="flex gap-1 text-secondary mb-3 shrink-0">
                {Array.from({ length: t.rating }).map((_, j) => (
                  <Star key={j} className="h-4 w-4" fill="currentColor" />
                ))}
              </div>
              <p className="text-primary-foreground/80 text-sm leading-relaxed overflow-y-auto pr-1">
                "{t.text}"
              </p>
            </div>
            <p className="font-heading text-lg font-semibold text-primary-foreground pt-4 shrink-0">
              {t.name}
            </p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

/* ─── Booking Teaser ─── */
const BookingTeaser = () => (
  <section className="py-16 md:py-24 bg-gradient-blush">
    <div className="container mx-auto px-4 text-center">
      <p className="font-accent text-2xl text-secondary mb-2">Ready?</p>
      <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-4 sm:mb-6">
        Ready for Your Perfect Fit?
      </h2>
      <p className="text-muted-foreground max-w-lg mx-auto mb-8 sm:mb-10 text-base sm:text-lg">
        Book your appointment today and experience the art of luxury tailoring.
        Walk in with a vision, walk out with confidence.
      </p>
      <Link
        to="/booking"
        className="inline-flex items-center justify-center gap-2 btn-shimmer rounded-full px-6 py-3.5 sm:px-10 sm:py-4 font-semibold text-primary-foreground shadow-gold transition-transform hover:scale-105 text-sm sm:text-lg max-w-full"
      >
        <Calendar className="h-5 w-5 shrink-0" /> Book Your Appointment
      </Link>
    </div>
  </section>
);

/* ─── Contact Strip ─── */
const ContactStrip = () => (
  <section className="py-16 md:py-24 bg-background">
    <div className="container mx-auto px-4">
      <div className="grid lg:grid-cols-2 gap-8 md:gap-12">
        {/* Map */}
        <div className="rounded-2xl overflow-hidden shadow-elegant h-64 sm:h-80 lg:h-auto lg:min-h-[380px]">
          <iframe
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3847.5403887069633!2d75.13766357416446!3d15.347192858364398!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bb8d729cbc9de9f%3A0xb53f76d755eeecab!2sL.M.%20Ladies%20Tailor!5e0!3m2!1sen!2sin!4v1771958578695!5m2!1sen!2sin"
            className="w-full h-full border-0"
            allowFullScreen
            loading="lazy"
            title="L.M. Ladies Tailor Location"
          />
        </div>
        {/* Info */}
        <div className="min-w-0">
          <p className="font-accent text-2xl text-secondary mb-2">Visit Us</p>
          <h2 className="font-heading text-3xl sm:text-4xl font-bold text-foreground mb-6 sm:mb-8">
            Find Our Boutique
          </h2>
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-maroon/10 text-maroon">
                <MapPin className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-foreground">Address</p>
                <p className="text-sm text-muted-foreground break-words">
                  Near Ganesh Temple, Dajiban Peth, Kamaripeth, New Hubli, Hubballi, Karnataka 580028
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-maroon/10 text-maroon">
                <Phone className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-foreground">Phone & WhatsApp</p>
                <a href="tel:+919916562127" className="text-sm text-muted-foreground hover:text-maroon">
                  +91 99165 62127
                </a>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-maroon/10 text-maroon">
                <Clock className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-foreground">Business Hours</p>
                <p className="text-sm text-muted-foreground">Mon–Sat: 11:00 AM – 9:00 PM</p>
                <p className="text-sm text-muted-foreground">Sunday: 11:00 AM – 9:00 PM</p>
              </div>
            </div>
          </div>
          <Link
            to="/contact"
            className="mt-8 inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border-2 border-maroon px-6 sm:px-8 py-3 font-semibold text-maroon transition-all hover:bg-maroon hover:text-primary-foreground text-sm sm:text-base"
          >
            Get in Touch →
          </Link>
        </div>
      </div>
    </div>
  </section>
);

/* ─── Import MapPin for ContactStrip ─── */
import { MapPin } from "lucide-react";

/* ─── Main Page ─── */
const Index = () => {
  return (
    <main className="overflow-x-clip">
      <Hero />
      <AboutStrip />
      <ServicesPreview />
      <BridalSpotlight />
      <WhyChooseUs />
      <HomeAppointment />
      <Testimonials />
      <BookingTeaser />
      <ContactStrip />
    </main>
  );
};

export default Index;
