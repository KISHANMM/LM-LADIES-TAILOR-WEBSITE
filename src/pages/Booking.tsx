import { useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Clock, ArrowRight, CheckCircle, Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

const serviceOptions = [
  "Designer Blouse Stitching",
  "Bridal Blouse",
  "Salwar Suits",
  "Alterations",
  "Custom Fittings",
  "Embroidery Work",
  "Home Appointment (Hubli)",
];

const timeSlots = [
  "11:00 AM", "12:00 PM", "1:00 PM", "2:00 PM",
  "3:00 PM", "4:00 PM", "5:00 PM", "6:00 PM",
  "7:00 PM", "8:00 PM",
];

const Booking = () => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    service: "",
    requirements: "",
    date: "",
    time: "",
    occasion: "Regular",
    address: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [bookingRef, setBookingRef] = useState("");

  const updateField = (field: string, value: string) =>
    setFormData((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ bookingReference: string }>("/api/appointments", {
        method: "POST",
        json: {
          fullName: formData.name,
          phoneNumber: formData.phone,
          email: formData.email || null,
          serviceType: formData.service,
          specificRequirements:
            formData.service === "Home Appointment (Hubli)" && formData.address
              ? `[Home Address: ${formData.address}] ${formData.requirements}`.trim()
              : formData.requirements || null,
          occasion: formData.occasion,
          appointmentDate: formData.date,
          appointmentTime: formData.time,
        },
      });
      setBookingRef(res.bookingReference);
      setSubmitted(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <main>
        <section className="min-h-screen flex items-center justify-center bg-gradient-blush pt-20">
          <div className="container mx-auto px-4 text-center">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-maroon/10">
              <CheckCircle className="h-10 w-10 text-maroon" />
            </div>
            <h1 className="font-heading text-4xl font-bold text-foreground mb-4">
              Appointment Request Sent!
            </h1>
            <p className="text-muted-foreground max-w-md mx-auto mb-6">
              Thank you, {formData.name}! We'll confirm your appointment for{" "}
              <strong>{formData.date}</strong> at <strong>{formData.time}</strong> via
              WhatsApp or phone shortly.
            </p>
            {bookingRef && (
              <div className="mx-auto mb-8 max-w-xs rounded-xl bg-maroon/5 border border-maroon/20 px-6 py-4">
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Booking Reference</p>
                <p className="font-mono text-xl font-bold text-maroon">{bookingRef}</p>
                <p className="text-xs text-muted-foreground mt-1">Keep this for tracking your booking.</p>
              </div>
            )}
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-full bg-maroon px-8 py-3 font-semibold text-primary-foreground transition-transform hover:scale-105"
            >
              Back to Home
            </Link>
            <Link
              to={`/track`}
              className="ml-4 inline-flex items-center gap-2 rounded-full border-2 border-maroon px-8 py-3 font-semibold text-maroon transition-all hover:bg-maroon hover:text-primary-foreground"
            >
              Track Your Booking
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main>
      {/* Hero */}
      <section className="bg-gradient-hero pt-32 pb-20">
        <div className="container mx-auto px-4 text-center">
          <p className="font-accent text-2xl text-secondary mb-2">Book Now</p>
          <h1 className="font-heading text-4xl md:text-6xl font-bold text-primary-foreground mb-4">
            Book Your Appointment
          </h1>
          <p className="text-primary-foreground/70 max-w-lg mx-auto">
            Schedule a consultation and let us bring your vision to life
          </p>
        </div>
      </section>

      {/* Form */}
      <section className="py-24 bg-background">
        <div className="container mx-auto px-4 max-w-2xl">
          {/* Steps indicator */}
          <div className="flex items-center justify-center gap-4 mb-12">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center gap-2">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-all ${step >= s
                    ? "bg-maroon text-primary-foreground"
                    : "border border-border text-muted-foreground"
                    }`}
                >
                  {s}
                </div>
                <span className={`hidden sm:inline text-sm ${step >= s ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                  {s === 1 ? "Personal Info" : s === 2 ? "Service" : "Date & Time"}
                </span>
                {s < 3 && <div className="w-8 h-px bg-border" />}
              </div>
            ))}
          </div>

          {/* Step 1 */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <label className="text-sm font-semibold text-foreground">Full Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  className="mt-2 w-full rounded-xl border border-border bg-card px-4 py-3 text-foreground outline-none focus:border-maroon focus:ring-1 focus:ring-maroon transition-colors"
                  placeholder="Enter your full name"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-foreground">Phone Number *</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  className="mt-2 w-full rounded-xl border border-border bg-card px-4 py-3 text-foreground outline-none focus:border-maroon focus:ring-1 focus:ring-maroon transition-colors"
                  placeholder="+91 XXXXX XXXXX"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-foreground">Email Address</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  className="mt-2 w-full rounded-xl border border-border bg-card px-4 py-3 text-foreground outline-none focus:border-maroon focus:ring-1 focus:ring-maroon transition-colors"
                  placeholder="your@email.com (optional)"
                />
              </div>
              <button
                onClick={() => formData.name && formData.phone && setStep(2)}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-maroon py-3.5 font-semibold text-primary-foreground transition-transform hover:scale-[1.02]"
              >
                Next <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Step 2 */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <label className="text-sm font-semibold text-foreground">Service Type *</label>
                <select
                  value={formData.service}
                  onChange={(e) => updateField("service", e.target.value)}
                  className="mt-2 w-full rounded-xl border border-border bg-card px-4 py-3 text-foreground outline-none focus:border-maroon focus:ring-1 focus:ring-maroon transition-colors"
                >
                  <option value="">Select a service</option>
                  {serviceOptions.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {/* Address field for Home Appointment */}
              {formData.service === "Home Appointment (Hubli)" && (
                <div>
                  <label className="text-sm font-semibold text-foreground">Your Address in Hubli *</label>
                  <textarea
                    value={formData.address}
                    onChange={(e) => updateField("address", e.target.value)}
                    rows={3}
                    className="mt-2 w-full rounded-xl border border-border bg-card px-4 py-3 text-foreground outline-none focus:border-maroon focus:ring-1 focus:ring-maroon transition-colors resize-none"
                    placeholder="Enter your full address in Hubli where we can visit..."
                  />
                  <p className="mt-1 text-xs text-muted-foreground">We provide home appointments within Hubli city limits — we'll come to your place for measurements and deliver at your doorstep!</p>
                </div>
              )}

              <div>
                <label className="text-sm font-semibold text-foreground">Specific Requirements</label>
                <textarea
                  value={formData.requirements}
                  onChange={(e) => updateField("requirements", e.target.value)}
                  rows={4}
                  className="mt-2 w-full rounded-xl border border-border bg-card px-4 py-3 text-foreground outline-none focus:border-maroon focus:ring-1 focus:ring-maroon transition-colors resize-none"
                  placeholder="Describe your requirements, reference images, preferences..."
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-foreground">Special Occasion</label>
                <div className="mt-2 flex gap-3">
                  {["Regular", "Bridal", "Festival"].map((o) => (
                    <button
                      key={o}
                      onClick={() => updateField("occasion", o)}
                      className={`rounded-full px-5 py-2 text-sm font-medium transition-all ${formData.occasion === o
                        ? "bg-maroon text-primary-foreground"
                        : "border border-border text-muted-foreground hover:border-maroon"
                        }`}
                    >
                      {o}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-4">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 rounded-full border border-border py-3.5 font-semibold text-muted-foreground transition-all hover:border-maroon hover:text-maroon"
                >
                  Back
                </button>
                <button
                  onClick={() => formData.service && setStep(3)}
                  className="flex-1 flex items-center justify-center gap-2 rounded-full bg-maroon py-3.5 font-semibold text-primary-foreground transition-transform hover:scale-[1.02]"
                >
                  Next <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Step 3 */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <label className="text-sm font-semibold text-foreground">Preferred Date *</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => updateField("date", e.target.value)}
                  min={new Date().toISOString().split("T")[0]}
                  className="mt-2 w-full rounded-xl border border-border bg-card px-4 py-3 text-foreground outline-none focus:border-maroon focus:ring-1 focus:ring-maroon transition-colors"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-foreground">Preferred Time *</label>
                <div className="mt-2 grid grid-cols-5 gap-2">
                  {timeSlots.map((t) => (
                    <button
                      key={t}
                      onClick={() => updateField("time", t)}
                      className={`rounded-lg px-2 py-2 text-xs font-medium transition-all ${formData.time === t
                        ? "bg-maroon text-primary-foreground"
                        : "border border-border text-muted-foreground hover:border-maroon"
                        }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Summary */}
              <div className="rounded-2xl border border-border bg-card p-6">
                <h3 className="font-heading text-lg font-semibold text-foreground mb-4">Booking Summary</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Name</span><span className="font-medium text-foreground">{formData.name}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Phone</span><span className="font-medium text-foreground">{formData.phone}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Service</span><span className="font-medium text-foreground">{formData.service}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Date</span><span className="font-medium text-foreground">{formData.date || "—"}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Time</span><span className="font-medium text-foreground">{formData.time || "—"}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Occasion</span><span className="font-medium text-foreground">{formData.occasion}</span></div>
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setStep(2)}
                  className="flex-1 rounded-full border border-border py-3.5 font-semibold text-muted-foreground transition-all hover:border-maroon hover:text-maroon"
                >
                  Back
                </button>
                <button
                  onClick={() => formData.date && formData.time && handleSubmit()}
                  disabled={loading || !formData.date || !formData.time}
                  className="flex-1 flex items-center justify-center gap-2 btn-shimmer rounded-full py-3.5 font-semibold text-primary-foreground shadow-gold transition-transform hover:scale-[1.02] disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calendar className="h-4 w-4" />}
                  {loading ? "Booking..." : "Confirm Booking"}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
};

export default Booking;
