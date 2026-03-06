import { useState } from "react";
import { Link } from "react-router-dom";
import { Search, Loader2, CheckCircle, Clock, AlertCircle, Package } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface TrackResult {
    bookingReference: string;
    serviceType: string;
    occasion: string;
    appointmentDate: string;
    appointmentTime: string;
    status: string;
}

const statusSteps = ["Pending", "Confirmed", "In Progress", "Completed"];

const statusIcons: Record<string, React.ReactNode> = {
    Pending: <Clock className="h-5 w-5" />,
    Confirmed: <CheckCircle className="h-5 w-5" />,
    "In Progress": <Package className="h-5 w-5" />,
    Completed: <CheckCircle className="h-5 w-5" />,
};

const TrackBooking = () => {
    const [ref, setRef] = useState("");
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<TrackResult | null>(null);
    const [error, setError] = useState("");

    const handleTrack = async () => {
        const trimmed = ref.trim().toUpperCase();
        if (!trimmed) return;
        setLoading(true);
        setError("");
        setResult(null);
        try {
            const data = await apiFetch<TrackResult>(`/api/appointments/track/${trimmed}`);
            setResult(data);
        } catch {
            setError("No booking found. Please enter a valid tracking ID.");
        } finally {
            setLoading(false);
        }
    };

    const currentStepIndex = result ? statusSteps.indexOf(result.status) : -1;

    return (
        <main>
            {/* Hero */}
            <section className="bg-gradient-hero pt-32 pb-20">
                <div className="container mx-auto px-4 text-center">
                    <p className="font-accent text-2xl text-secondary mb-2">Track</p>
                    <h1 className="font-heading text-4xl md:text-6xl font-bold text-primary-foreground mb-4">
                        Track Your Booking
                    </h1>
                    <p className="text-primary-foreground/70 max-w-lg mx-auto">
                        Enter your booking reference to check the current status
                    </p>
                </div>
            </section>

            {/* Search */}
            <section className="py-24 bg-background">
                <div className="container mx-auto px-4 max-w-xl">
                    <div className="flex gap-3">
                        <input
                            type="text"
                            value={ref}
                            onChange={(e) => setRef(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleTrack()}
                            placeholder="e.g. LM-A3BK91"
                            className="flex-1 rounded-xl border border-border bg-card px-4 py-3.5 text-foreground font-mono text-lg tracking-wider outline-none focus:border-maroon focus:ring-1 focus:ring-maroon transition-colors uppercase placeholder:normal-case placeholder:font-sans placeholder:text-base placeholder:tracking-normal"
                        />
                        <button
                            onClick={handleTrack}
                            disabled={loading || !ref.trim()}
                            className="flex items-center gap-2 rounded-xl bg-maroon px-6 py-3.5 font-semibold text-primary-foreground transition-transform hover:scale-105 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />}
                            Track
                        </button>
                    </div>

                    {/* Error */}
                    {error && (
                        <div className="mt-6 flex items-center gap-3 rounded-xl bg-red-50 border border-red-200 p-4 text-red-600">
                            <AlertCircle className="h-5 w-5 shrink-0" />
                            <p className="text-sm">{error}</p>
                        </div>
                    )}

                    {/* Result */}
                    {result && (
                        <div className="mt-10">
                            {/* Reference badge */}
                            <div className="text-center mb-8">
                                <span className="inline-block rounded-full bg-maroon/10 border border-maroon/20 px-5 py-2 font-mono text-lg font-bold text-maroon">
                                    {result.bookingReference}
                                </span>
                            </div>

                            {/* Status Timeline */}
                            <div className="relative mb-10">
                                <div className="flex justify-between">
                                    {statusSteps.map((step, i) => {
                                        const isActive = i <= currentStepIndex;
                                        const isCurrent = i === currentStepIndex;
                                        return (
                                            <div key={step} className="flex flex-col items-center relative z-10" style={{ width: "25%" }}>
                                                <div
                                                    className={`flex h-12 w-12 items-center justify-center rounded-full border-2 transition-all ${isCurrent
                                                        ? "bg-maroon border-maroon text-primary-foreground scale-110 shadow-gold"
                                                        : isActive
                                                            ? "bg-maroon/80 border-maroon/80 text-primary-foreground"
                                                            : "bg-card border-border text-muted-foreground"
                                                        }`}
                                                >
                                                    {statusIcons[step]}
                                                </div>
                                                <p
                                                    className={`mt-2 text-xs font-semibold text-center ${isCurrent ? "text-maroon" : isActive ? "text-foreground" : "text-muted-foreground"
                                                        }`}
                                                >
                                                    {step}
                                                </p>
                                            </div>
                                        );
                                    })}
                                </div>
                                {/* Connector line */}
                                <div className="absolute top-6 left-[12.5%] right-[12.5%] h-0.5 bg-border -z-0">
                                    <div
                                        className="h-full bg-maroon transition-all duration-500"
                                        style={{ width: `${Math.max(0, currentStepIndex) * 33.33}%` }}
                                    />
                                </div>
                            </div>

                            {/* Booking Details */}
                            <div className="rounded-2xl border border-border bg-card p-6">
                                <h3 className="font-heading text-lg font-semibold text-foreground mb-4">Booking Details</h3>
                                <div className="space-y-3 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Service</span>
                                        <span className="font-medium text-foreground">{result.serviceType}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Occasion</span>
                                        <span className="font-medium text-foreground">{result.occasion}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Date</span>
                                        <span className="font-medium text-foreground">{result.appointmentDate}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Time</span>
                                        <span className="font-medium text-foreground">{result.appointmentTime}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Status</span>
                                        <span className="font-semibold text-maroon">{result.status}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Help text */}
                    <p className="mt-8 text-center text-sm text-muted-foreground">
                        Don't have a reference?{" "}
                        <Link to="/booking" className="text-maroon font-semibold hover:underline">
                            Book an appointment
                        </Link>{" "}
                        to get one.
                    </p>
                </div>
            </section>
        </main>
    );
};

export default TrackBooking;
