import aboutImg from "@/assets/about-studio.jpg";
import { Crown, Heart, Sparkles, Target } from "lucide-react";
import { useInView, useCountUp } from "@/hooks/useAnimations";

const values = [
  { icon: Target, title: "Precision", desc: "Every measurement, every stitch, calculated to perfection" },
  { icon: Sparkles, title: "Elegance", desc: "Designs that make you stand out and feel extraordinary" },
  { icon: Heart, title: "Trust", desc: "160+ Google reviews from our loyal clientele" },
  { icon: Crown, title: "Creativity", desc: "Unique designs that bring your vision to life" },
];

const timeline = [
  { year: "2012", title: "The Beginning", desc: "L.M. Ladies Tailor was founded with a passion for perfect stitching" },
  { year: "2018", title: "Growing Trust", desc: "Reached 50+ loyal customers and expanded bridal services" },
  { year: "2020", title: "Mastering Craft", desc: "Introduced premium embroidery and designer blouse collections" },
  { year: "2023", title: "160+ Reviews", desc: "Achieved 4.9 rating with 160+ Google reviews" },
  { year: "2025", title: "Digital Presence", desc: "Launched online booking and expanded our reach across Karnataka" },
];

const StatItem = ({ end, suffix, label }: { end: number; suffix: string; label: string }) => {
  const { ref, inView } = useInView();
  const count = useCountUp(end, 2000, inView);
  return (
    <div ref={ref} className="text-center min-w-0">
      <p className="font-heading text-2xl sm:text-4xl font-bold text-maroon">{count}{suffix}</p>
      <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-tight">{label}</p>
    </div>
  );
};

const About = () => {
  return (
    <main className="overflow-x-clip">
      {/* Hero */}
      <section className="bg-gradient-hero pt-28 pb-16 sm:pt-32 sm:pb-20">
        <div className="container mx-auto px-4 text-center">
          <p className="font-accent text-2xl text-secondary mb-2">Our Story</p>
          <h1 className="font-heading text-3xl sm:text-4xl md:text-6xl font-bold text-primary-foreground mb-4 leading-tight">
            About L.M. Ladies Tailor
          </h1>
          <p className="text-primary-foreground/70 max-w-lg mx-auto text-sm sm:text-base">
            Where passion meets precision — crafting confidence since 2012
          </p>
        </div>
      </section>

      {/* Story */}
      <section className="py-16 md:py-24 bg-background">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-8 md:gap-12 lg:gap-16 items-center">
            <img
              src={aboutImg}
              alt="Our tailoring studio"
              className="rounded-2xl shadow-elegant w-full object-cover aspect-[4/3]"
              loading="lazy"
            />
            <div className="min-w-0">
              <p className="font-accent text-2xl text-secondary mb-2">Since 2012</p>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold text-foreground mb-4 sm:mb-6">
                Our Journey of Craftsmanship
              </h2>
              <div className="space-y-4 text-sm sm:text-base text-muted-foreground leading-relaxed">
                <p>
                  L.M. Ladies Tailor began with a simple belief: every woman deserves garments that fit
                  perfectly and make her feel extraordinary. What started as a small tailoring shop near
                  Ganesh Temple in Hubli has grown into one of the city's most trusted boutiques.
                </p>
                <p>
                  With over 14 years of dedicated craftsmanship, we've crafted 4000+ outfits, earning a
                  4.9 Google rating with 160+ reviews. Our commitment to quality, precision,
                  and timely delivery has made us the go-to choice for bridal blouses, designer
                  wear, and custom fittings.
                </p>
                <p>
                  We don't just stitch garments — we craft confidence.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:gap-6 md:gap-8 mt-8">
                <StatItem end={4000} suffix="+" label="Outfits Crafted" />
                <StatItem end={160} suffix="+" label="Google Reviews" />
                <StatItem end={14} suffix="+" label="Years" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-16 md:py-24 bg-gradient-blush">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <p className="font-accent text-2xl text-secondary mb-2">Our Purpose</p>
          <h2 className="font-heading text-3xl sm:text-4xl font-bold text-foreground mb-6 sm:mb-8">Mission & Vision</h2>
          <div className="space-y-6 sm:space-y-8">
            <div className="rounded-2xl bg-card border border-border p-6 sm:p-8 shadow-sm">
              <h3 className="font-heading text-xl sm:text-2xl font-semibold text-foreground mb-3">Our Mission</h3>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                To deliver luxury tailoring that celebrates every woman's uniqueness, combining
                traditional craftsmanship with modern design sensibilities.
              </p>
            </div>
            <div className="rounded-2xl bg-card border border-border p-6 sm:p-8 shadow-sm">
              <h3 className="font-heading text-xl sm:text-2xl font-semibold text-foreground mb-3">Our Vision</h3>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                To be Karnataka's most beloved ladies' tailoring boutique, known for impeccable
                quality, innovative designs, and an experience that makes every client feel special.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-16 md:py-24 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-10 md:mb-16">
            <p className="font-accent text-2xl text-secondary mb-2">What Drives Us</p>
            <h2 className="font-heading text-3xl sm:text-4xl font-bold text-foreground">Our Values</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {values.map((v) => (
              <div key={v.title} className="text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-gold text-primary-foreground shadow-gold">
                  <v.icon className="h-7 w-7" />
                </div>
                <h3 className="font-heading text-xl font-semibold text-foreground mb-2">{v.title}</h3>
                <p className="text-sm text-muted-foreground">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="py-16 md:py-24 bg-maroon-dark">
        <div className="container mx-auto px-4">
          <div className="text-center mb-10 md:mb-16">
            <p className="font-accent text-2xl text-secondary mb-2">Our Journey</p>
            <h2 className="font-heading text-3xl sm:text-4xl font-bold text-primary-foreground">Milestones</h2>
          </div>
          <div className="max-w-2xl mx-auto space-y-6 sm:space-y-8">
            {timeline.map((item) => (
              <div key={item.year} className="flex gap-4 sm:gap-6">
                <div className="shrink-0 w-12 sm:w-16 text-right">
                  <span className="font-heading text-lg sm:text-xl font-bold text-secondary">{item.year}</span>
                </div>
                <div className="min-w-0 flex-1 relative pl-4 sm:pl-6 border-l border-primary-foreground/20 pb-4">
                  <div className="absolute left-[-5px] top-2 h-2.5 w-2.5 rounded-full bg-secondary" />
                  <h3 className="font-heading text-lg font-semibold text-primary-foreground">{item.title}</h3>
                  <p className="text-sm text-primary-foreground/60 mt-1">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
};

export default About;
