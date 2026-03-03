import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { isLoggedIn } from "@/lib/auth";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import { Loader2, CheckCircle, Clock, XCircle, MessageSquare, ChevronDown } from "lucide-react";

interface ContactInquiry {
    id: number;
    referenceId: string;
    fullName: string;
    phoneNumber: string;
    serviceType: string;
    serviceRequired: string;
    message: string;
    status: string;
    createdAt: string;
}

const statusColors: Record<string, string> = {
    Pending: "bg-amber-100 text-amber-700 border-amber-200",
    Completed: "bg-green-100 text-green-700 border-green-200",
};

const StatusIcon = ({ status }: { status: string }) => {
    if (status === "Completed") return <CheckCircle className="h-3.5 w-3.5" />;
    if (status === "Pending") return <Clock className="h-3.5 w-3.5" />;
    return <XCircle className="h-3.5 w-3.5" />;
};

const AdminContacts = () => {
    const navigate = useNavigate();
    const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState("");
    const [expandedId, setExpandedId] = useState<number | null>(null);
    const [updatingId, setUpdatingId] = useState<number | null>(null);

    useEffect(() => {
        if (!isLoggedIn()) {
            navigate("/admin");
            return;
        }
        fetchInquiries();
    }, [filterStatus]);

    const fetchInquiries = async () => {
        setLoading(true);
        try {
            const url = filterStatus ? `/api/contact?status=${filterStatus}` : "/api/contact";
            const data = await apiFetch<ContactInquiry[]>(url);
            setInquiries(data);
        } catch {
            toast.error("Failed to load contact inquiries.");
        } finally {
            setLoading(false);
        }
    };

    const updateStatus = async (id: number, newStatus: string) => {
        setUpdatingId(id);
        try {
            await apiFetch(`/api/contact/${id}/status`, {
                method: "PATCH",
                json: { status: newStatus },
            });
            setInquiries((prev) =>
                prev.map((i) => (i.id === id ? { ...i, status: newStatus } : i))
            );
            toast.success(`Marked as ${newStatus}`);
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
                            <MessageSquare className="h-7 w-7 text-maroon" /> Contact Inquiries
                        </h1>
                        <p className="text-muted-foreground text-sm mt-1">
                            {inquiries.length} {filterStatus || "total"} inquir{inquiries.length === 1 ? "y" : "ies"}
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
                            <option value="Completed">Completed</option>
                        </select>
                        <button
                            onClick={fetchInquiries}
                            className="rounded-xl border border-border bg-card px-4 py-2 text-sm text-muted-foreground hover:border-maroon hover:text-maroon transition"
                        >
                            Refresh
                        </button>
                    </div>
                </div>

                {/* Table */}
                {loading ? (
                    <div className="flex items-center justify-center py-24">
                        <Loader2 className="h-8 w-8 animate-spin text-maroon" />
                    </div>
                ) : inquiries.length === 0 ? (
                    <div className="text-center py-24 text-muted-foreground">
                        <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-20" />
                        <p>No contact inquiries found.</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {inquiries.map((inq) => (
                            <div
                                key={inq.id}
                                className="rounded-2xl border border-border bg-card overflow-hidden transition-all"
                            >
                                {/* Row */}
                                <div
                                    className="flex flex-col sm:flex-row sm:items-center gap-3 p-5 cursor-pointer hover:bg-muted/30 transition"
                                    onClick={() => setExpandedId(expandedId === inq.id ? null : inq.id)}
                                >
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2 mb-1">
                                            <span className="font-mono text-xs font-semibold text-maroon bg-maroon/10 px-2.5 py-0.5 rounded-full">
                                                {inq.referenceId}
                                            </span>
                                            <span className={`inline-flex items-center gap-1.5 text-xs font-medium border px-2.5 py-0.5 rounded-full ${statusColors[inq.status] ?? "bg-muted text-muted-foreground"}`}>
                                                <StatusIcon status={inq.status} /> {inq.status}
                                            </span>
                                        </div>
                                        <p className="font-semibold text-foreground truncate">{inq.fullName}</p>
                                        <p className="text-sm text-muted-foreground">{inq.phoneNumber} · {inq.serviceRequired}</p>
                                    </div>
                                    <div className="flex items-center gap-3 shrink-0">
                                        <span className="text-xs text-muted-foreground hidden md:block">
                                            {formatDate(inq.createdAt)}
                                        </span>
                                        {inq.status === "Pending" ? (
                                            <button
                                                onClick={(e) => { e.stopPropagation(); updateStatus(inq.id, "Completed"); }}
                                                disabled={updatingId === inq.id}
                                                className="rounded-full bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700 transition disabled:opacity-60"
                                            >
                                                {updatingId === inq.id ? <Loader2 className="h-3 w-3 animate-spin" /> : "Mark Complete"}
                                            </button>
                                        ) : (
                                            <button
                                                onClick={(e) => { e.stopPropagation(); updateStatus(inq.id, "Pending"); }}
                                                disabled={updatingId === inq.id}
                                                className="rounded-full border border-amber-300 text-amber-700 px-3 py-1.5 text-xs font-semibold hover:bg-amber-50 transition disabled:opacity-60"
                                            >
                                                {updatingId === inq.id ? <Loader2 className="h-3 w-3 animate-spin" /> : "Mark Pending"}
                                            </button>
                                        )}
                                        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${expandedId === inq.id ? "rotate-180" : ""}`} />
                                    </div>
                                </div>

                                {/* Expanded details */}
                                {expandedId === inq.id && (
                                    <div className="border-t border-border px-5 py-4 bg-muted/20">
                                        <div className="grid sm:grid-cols-2 gap-4 text-sm mb-4">
                                            <div><span className="text-muted-foreground">Service Type</span><p className="font-medium text-foreground">{inq.serviceType}</p></div>
                                            <div><span className="text-muted-foreground">Service Required</span><p className="font-medium text-foreground">{inq.serviceRequired}</p></div>
                                            <div><span className="text-muted-foreground">Phone</span><p className="font-medium text-foreground">{inq.phoneNumber}</p></div>
                                            <div><span className="text-muted-foreground">Submitted</span><p className="font-medium text-foreground">{formatDate(inq.createdAt)}</p></div>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground text-sm">Message</span>
                                            <p className="mt-1 text-foreground bg-card rounded-xl border border-border p-3 text-sm whitespace-pre-wrap">{inq.message}</p>
                                        </div>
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

export default AdminContacts;
