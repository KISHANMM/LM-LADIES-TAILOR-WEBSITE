import { useState } from "react";
import { MapPin, Phone, Clock, MessageCircle, Mail, Send, Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

const serviceTypeOptions = [
  "General Inquiry",
  "Pricing & Estimates",
  "Availability",
  "Custom Order",
  "Other",
];

const serviceRequiredOptions = [
  "Designer Blouse",
  "Bridal Blouse",
  "Salwar Suits",
  "Alterations",
  "Custom Fittings",
  "Embroidery Work",
];

const Contact = () => {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    serviceType: "",
    serviceRequired: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);
  const [referenceId, setReferenceId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ referenceId: string; message: string }>("/api/contact", {
        method: "POST",
        json: {
          fullName: form.name,
          phoneNumber: form.phone,
          serviceType: form.serviceType || "General Inquiry",
          serviceRequired: form.serviceRequired || "Not specified",
          message: form.message,
        },
      });
      setReferenceId(res.referenceId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="overflow-x-clip">
      {/* Hero */}
      <section className="bg-gradient-hero pt-28 pb-16 sm:pt-32 sm:pb-20">
        <div className="container mx-auto px-4 text-center">
          <p className="font-accent text-2xl text-secondary mb-2">Get in Touch</p>
          <h1 className="font-heading text-3xl sm:text-4xl md:text-6xl font-bold text-primary-foreground mb-4 leading-tight">
            Contact Us
          </h1>
          <p className="text-primary-foreground/70 max-w-lg mx-auto text-sm sm:text-base">
            We'd love to hear from you. Reach out for appointments, queries, or just to say hello!
          </p>
        </div>
      </section>

      {/* Content */}
      <section className="py-16 md:py-24 bg-background">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-16">
            {/* Contact Info */}
            <div className="min-w-0">
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground mb-6 sm:mb-8">
                Visit Our Boutique
              </h2>
              <div className="space-y-6 mb-8 sm:mb-10">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl bg-maroon/10 text-maroon">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-foreground mb-1">Address</p>
                    <p className="text-muted-foreground text-sm break-words">
                      Near Ganesh Temple, Dajiban Peth, Kamaripeth,<br className="hidden sm:inline" />
                      {" "}New Hubli, Hubballi, Karnataka 580028
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl bg-maroon/10 text-maroon">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-foreground mb-1">Phone</p>
                    <a href="tel:+919916562127" className="text-muted-foreground text-sm hover:text-maroon transition-colors">
                      +91 99165 62127
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl bg-maroon/10 text-maroon">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-foreground mb-1">WhatsApp</p>
                    <a
                      href="https://wa.me/919916562127?text=Hi!%20I'd%20like%20to%20know%20more%20about%20your%20services."
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-muted-foreground text-sm hover:text-maroon transition-colors"
                    >
                      Chat with us on WhatsApp →
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl bg-maroon/10 text-maroon">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-foreground mb-1">Business Hours</p>
                    <p className="text-muted-foreground text-sm">Monday–Saturday: 11:00 AM – 9:00 PM</p>
                    <p className="text-muted-foreground text-sm">Sunday: 11:00 AM – 9:00 PM</p>
                  </div>
                </div>
              </div>

              {/* Map */}
              <div className="rounded-2xl overflow-hidden shadow-elegant h-60 sm:h-64">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3847.5403887069633!2d75.13766357416446!3d15.347192858364398!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bb8d729cbc9de9f%3A0xb53f76d755eeecab!2sL.M.%20Ladies%20Tailor!5e0!3m2!1sen!2sin!4v1771958578695!5m2!1sen!2sin"
                  className="w-full h-full border-0"
                  allowFullScreen
                  loading="lazy"
                  title="L.M. Ladies Tailor Location"
                />
              </div>
            </div>

            {/* Contact Form */}
            <div className="min-w-0">
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground mb-6 sm:mb-8">
                Send Us a Message
              </h2>
              {referenceId ? (
                <div className="rounded-2xl border border-border bg-card p-6 sm:p-12 text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-maroon/10">
                    <Mail className="h-8 w-8 text-maroon" />
                  </div>
                  <h3 className="font-heading text-2xl font-semibold text-foreground mb-2">Message Sent!</h3>
                  <p className="text-sm sm:text-base text-muted-foreground mb-4">We'll get back to you within 24 hours.</p>
                  <div className="rounded-xl bg-maroon/5 border border-maroon/20 px-4 sm:px-6 py-4">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Your Reference ID</p>
                    <p className="font-mono text-base sm:text-lg font-bold text-maroon break-all">{referenceId}</p>
                    <p className="text-xs text-muted-foreground mt-1">Keep this for tracking your inquiry.</p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label className="text-sm font-semibold text-foreground">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="mt-2 w-full rounded-xl border border-border bg-card px-3.5 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base text-foreground outline-none focus:border-maroon focus:ring-1 focus:ring-maroon transition-colors"
                      placeholder="Your name"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-foreground">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="mt-2 w-full rounded-xl border border-border bg-card px-3.5 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base text-foreground outline-none focus:border-maroon focus:ring-1 focus:ring-maroon transition-colors"
                      placeholder="+91 XXXXX XXXXX"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-foreground">Service Type</label>
                    <select
                      value={form.serviceType}
                      onChange={(e) => setForm({ ...form, serviceType: e.target.value })}
                      className="mt-2 w-full rounded-xl border border-border bg-card px-3.5 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base text-foreground outline-none focus:border-maroon focus:ring-1 focus:ring-maroon transition-colors"
                    >
                      <option value="">Select inquiry type (optional)</option>
                      {serviceTypeOptions.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-foreground">Service Required</label>
                    <select
                      value={form.serviceRequired}
                      onChange={(e) => setForm({ ...form, serviceRequired: e.target.value })}
                      className="mt-2 w-full rounded-xl border border-border bg-card px-3.5 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base text-foreground outline-none focus:border-maroon focus:ring-1 focus:ring-maroon transition-colors"
                    >
                      <option value="">Select a service (optional)</option>
                      {serviceRequiredOptions.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-foreground">Message *</label>
                    <textarea
                      required
                      rows={4}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      className="mt-2 w-full rounded-xl border border-border bg-card px-3.5 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base text-foreground outline-none focus:border-maroon focus:ring-1 focus:ring-maroon transition-colors resize-none"
                      placeholder="How can we help you?"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 rounded-full bg-maroon py-3.5 text-sm sm:text-base font-semibold text-primary-foreground transition-transform hover:scale-[1.02] disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    {loading ? "Sending..." : "Send Message"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Contact;
