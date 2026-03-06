import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { isLoggedIn } from "@/lib/auth";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import { Loader2, CheckCircle, Clock, XCircle, CalendarDays, ChevronDown, Package } from "lucide-react";

interface Booking {
    id: number;
    bookingReference: string;
    fullName: string;
    phoneNumber: string;
    email?: string;
    serviceType: string;
    specificRequirements?: string;
    occasion: string;
    appointmentDate: string;
    appointmentTime: string;
    status: string;
    createdAt: string;
}

const statusColors: Record<string, string> = {
    Pending: "bg-amber-100 text-amber-700 border-amber-200",
    Confirmed: "bg-blue-100 text-blue-700 border-blue-200",
    "In Progress": "bg-purple-100 text-purple-700 border-purple-200",
    Completed: "bg-green-100 text-green-700 border-green-200",
    Cancelled: "bg-red-100 text-red-700 border-red-200",
};

const StatusIcon = ({ status }: { status: string }) => {
    if (status === "Completed") return <CheckCircle className="h-3.5 w-3.5" />;
    if (status === "In Progress") return <Package className="h-3.5 w-3.5" />;
    if (status === "Confirmed") return <CheckCircle className="h-3.5 w-3.5" />;
    if (status === "Pending") return <Clock className="h-3.5 w-3.5" />;
    return <XCircle className="h-3.5 w-3.5" />;
};

const AdminBookings = () => {
    const navigate = useNavigate();
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState("");
    const [expandedId, setExpandedId] = useState<number | null>(null);
    const [updatingId, setUpdatingId] = useState<number | null>(null);

    useEffect(() => {
        if (!isLoggedIn()) {
            navigate("/admin");
            return;
        }
        fetchBookings();
    }, [filterStatus]);

    const fetchBookings = async () => {
        setLoading(true);
        try {
            const url = filterStatus ? `/api/appointments?status=${filterStatus}` : "/api/appointments";
            const data = await apiFetch<Booking[]>(url);
            setBookings(data);
        } catch {
            toast.error("Failed to load bookings.");
        } finally {
            setLoading(false);
        }
    };

    const updateStatus = async (id: number, newStatus: string) => {
        setUpdatingId(id);
        try {
            await apiFetch(`/api/appointments/${id}/status`, {
                method: "PATCH",
                json: { status: newStatus },
            });
            setBookings((prev) =>
                prev.map((b) => (b.id === id ? { ...b, status: newStatus } : b))
            );
            toast.success(`Booking marked as ${newStatus}`);
        } catch {
            toast.error("Failed to update status.");
        } finally {
            setUpdatingId(null);
        }
    };

    const formatDate = (iso: string) =>
        new Date(iso).toLocaleString("en-IN", {
            day: "2-digit", month: "short", year: "numeric",
            hour: "2-digit", minute: "2-digit",
        });

    return (
        <main className="min-h-screen bg-background pt-24 pb-16 px-4">
            <div className="container mx-auto max-w-6xl">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="font-heading text-3xl font-bold text-foreground flex items-center gap-2">
                            <CalendarDays className="h-7 w-7 text-maroon" /> Bookings
                        </h1>
                        <p className="text-muted-foreground text-sm mt-1">
                            {bookings.length} {filterStatus || "total"} booking{bookings.length !== 1 ? "s" : ""}
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <select
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            className="rounded-xl border border-border bg-card px-4 py-2 text-sm text-foreground focus:outline-none focus:border-maroon"
                        >
                            <option value="">All Statuses</option>
                            <option value="Pending">Pending</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                        </select>
                        <button
                            onClick={fetchBookings}
                            className="rounded-xl border border-border bg-card px-4 py-2 text-sm text-muted-foreground hover:border-maroon hover:text-maroon transition"
                        >
                            Refresh
                        </button>
                    </div>
                </div>

                {/* List */}
                {loading ? (
                    <div className="flex items-center justify-center py-24">
                        <Loader2 className="h-8 w-8 animate-spin text-maroon" />
                    </div>
                ) : bookings.length === 0 ? (
                    <div className="text-center py-24 text-muted-foreground">
                        <CalendarDays className="h-12 w-12 mx-auto mb-4 opacity-20" />
                        <p>No bookings found.</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {bookings.map((b) => (
                            <div key={b.id} className="rounded-2xl border border-border bg-card overflow-hidden">
                                {/* Row */}
                                <div
                                    className="flex flex-col sm:flex-row sm:items-center gap-3 p-5 cursor-pointer hover:bg-muted/30 transition"
                                    onClick={() => setExpandedId(expandedId === b.id ? null : b.id)}
                                >
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2 mb-1">
                                            <span className="font-mono text-xs font-semibold text-maroon bg-maroon/10 px-2.5 py-0.5 rounded-full">
                                                {b.bookingReference}
                                            </span>
                                            <span className={`inline-flex items-center gap-1.5 text-xs font-medium border px-2.5 py-0.5 rounded-full ${statusColors[b.status] ?? "bg-muted text-muted-foreground"}`}>
                                                <StatusIcon status={b.status} /> {b.status}
                                            </span>
                                            <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{b.occasion}</span>
                                        </div>
                                        <p className="font-semibold text-foreground truncate">{b.fullName}</p>
                                        <p className="text-sm text-muted-foreground">{b.serviceType} · {b.appointmentDate} at {b.appointmentTime}</p>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                                        {b.status === "Pending" && (
                                            <>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); updateStatus(b.id, "Confirmed"); }}
                                                    disabled={updatingId === b.id}
                                                    className="rounded-full bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition disabled:opacity-60"
                                                >
                                                    {updatingId === b.id ? <Loader2 className="h-3 w-3 animate-spin" /> : "Confirm"}
                                                </button>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); updateStatus(b.id, "Cancelled"); }}
                                                    disabled={updatingId === b.id}
                                                    className="rounded-full border border-red-300 text-red-600 px-3 py-1.5 text-xs font-semibold hover:bg-red-50 transition disabled:opacity-60"
                                                >
                                                    Cancel
                                                </button>
                                            </>
                                        )}
                                        {b.status === "Confirmed" && (
                                            <>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); updateStatus(b.id, "In Progress"); }}
                                                    disabled={updatingId === b.id}
                                                    className="rounded-full bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-700 transition disabled:opacity-60"
                                                >
                                                    {updatingId === b.id ? <Loader2 className="h-3 w-3 animate-spin" /> : "Start Work"}
                                                </button>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); updateStatus(b.id, "Cancelled"); }}
                                                    disabled={updatingId === b.id}
                                                    className="rounded-full border border-red-300 text-red-600 px-3 py-1.5 text-xs font-semibold hover:bg-red-50 transition disabled:opacity-60"
                                                >
                                                    Cancel
                                                </button>
                                            </>
                                        )}
                                        {b.status === "In Progress" && (
                                            <>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); updateStatus(b.id, "Completed"); }}
                                                    disabled={updatingId === b.id}
                                                    className="rounded-full bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700 transition disabled:opacity-60"
                                                >
                                                    {updatingId === b.id ? <Loader2 className="h-3 w-3 animate-spin" /> : "✓ Complete"}
                                                </button>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); updateStatus(b.id, "Cancelled"); }}
                                                    disabled={updatingId === b.id}
                                                    className="rounded-full border border-red-300 text-red-600 px-3 py-1.5 text-xs font-semibold hover:bg-red-50 transition disabled:opacity-60"
                                                >
                                                    Cancel
                                                </button>
                                            </>
                                        )}
                                        {b.status === "Completed" && (
                                            <span className="text-xs font-semibold text-green-600 flex items-center gap-1">
                                                <CheckCircle className="h-3.5 w-3.5" /> Done
                                            </span>
                                        )}
                                        {b.status === "Cancelled" && (
                                            <button
                                                onClick={(e) => { e.stopPropagation(); updateStatus(b.id, "Pending"); }}
                                                disabled={updatingId === b.id}
                                                className="rounded-full border border-amber-300 text-amber-700 px-3 py-1.5 text-xs font-semibold hover:bg-amber-50 transition disabled:opacity-60"
                                            >
                                                Reopen
                                            </button>
                                        )}
                                        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${expandedId === b.id ? "rotate-180" : ""}`} />
                                    </div>
                                </div>

                                {/* Expanded */}
                                {expandedId === b.id && (
                                    <div className="border-t border-border px-5 py-4 bg-muted/20">
                                        <div className="grid sm:grid-cols-3 gap-4 text-sm">
                                            <div><span className="text-muted-foreground">Phone</span><p className="font-medium text-foreground">{b.phoneNumber}</p></div>
                                            <div><span className="text-muted-foreground">Email</span><p className="font-medium text-foreground">{b.email ?? "—"}</p></div>
                                            <div><span className="text-muted-foreground">Occasion</span><p className="font-medium text-foreground">{b.occasion}</p></div>
                                            <div><span className="text-muted-foreground">Date</span><p className="font-medium text-foreground">{b.appointmentDate}</p></div>
                                            <div><span className="text-muted-foreground">Time Slot</span><p className="font-medium text-foreground">{b.appointmentTime}</p></div>
                                            <div><span className="text-muted-foreground">Submitted</span><p className="font-medium text-foreground">{formatDate(b.createdAt)}</p></div>
                                        </div>
                                        {b.specificRequirements && (
                                            <div className="mt-4">
                                                <span className="text-muted-foreground text-sm">Special Requirements</span>
                                                <p className="mt-1 text-foreground bg-card rounded-xl border border-border p-3 text-sm whitespace-pre-wrap">{b.specificRequirements}</p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </main>
    );
};

export default AdminBookings;
