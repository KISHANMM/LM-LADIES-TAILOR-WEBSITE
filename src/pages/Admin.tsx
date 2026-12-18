import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Lock, User, Eye, EyeOff, LogOut, Key, Loader2, ShieldCheck } from "lucide-react";
import { login, logout, isLoggedIn, getProfile, changePassword, AuthProfile } from "@/lib/auth";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

const Admin = () => {
    const navigate = useNavigate();

    // Auth state
    const [loggedIn, setLoggedIn] = useState(isLoggedIn());
    const [profile, setProfile] = useState<AuthProfile | null>(null);
    const [pendingBookings, setPendingBookings] = useState(0);
    const [pendingContacts, setPendingContacts] = useState(0);

    // Login form
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loginLoading, setLoginLoading] = useState(false);

    // Change password form
    const [currentPw, setCurrentPw] = useState("");
    const [newPw, setNewPw] = useState("");
    const [confirmPw, setConfirmPw] = useState("");
    const [pwLoading, setPwLoading] = useState(false);

    useEffect(() => {
        if (!loggedIn) return;

        getProfile()
            .then(setProfile)
            .catch(() => {
                logout();
                setLoggedIn(false);
            });

        const fetchPendingCounts = async () => {
            const [bookingsRes, contactsRes] = await Promise.allSettled([
                apiFetch<unknown[]>("/api/appointments?status=Pending"),
                apiFetch<unknown[]>("/api/contact?status=Pending"),
            ]);
            if (bookingsRes.status === "fulfilled") {
                setPendingBookings(bookingsRes.value.length);
            }
            if (contactsRes.status === "fulfilled") {
                setPendingContacts(contactsRes.value.length);
            }
        };

        fetchPendingCounts();
        const interval = window.setInterval(fetchPendingCounts, 30000);
        window.addEventListener("focus", fetchPendingCounts);
        return () => {
            window.clearInterval(interval);
            window.removeEventListener("focus", fetchPendingCounts);
        };
    }, [loggedIn]);

    const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoginLoading(true);
        try {
            await login(username, password);
            setLoggedIn(true);
            toast.success("Welcome back, " + username + "!");
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Login failed.";
            toast.error(msg);
        } finally {
            setLoginLoading(false);
        }
    };

    const handleLogout = () => {
        logout();
        setLoggedIn(false);
        setProfile(null);
        toast.info("Logged out.");
    };

    const handleChangePassword = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (newPw !== confirmPw) {
            toast.error("New passwords do not match.");
            return;
        }
        if (newPw.length < 6) {
            toast.error("Password must be at least 6 characters.");
            return;
        }
        setPwLoading(true);
        try {
            const res = await changePassword(currentPw, newPw);
            toast.success(res.message);
            setCurrentPw("");
            setNewPw("");
            setConfirmPw("");
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Failed to change password.";
            toast.error(msg);
        } finally {
            setPwLoading(false);
        }
    };

    // ── Login Screen ────────────────────────────────────────────────
    if (!loggedIn) {
        return (
            <main className="min-h-screen bg-gradient-hero flex items-center justify-center pt-20 pb-10 px-4">
                <div className="w-full max-w-sm">
                    <div className="text-center mb-8">
                        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 backdrop-blur">
                            <ShieldCheck className="h-8 w-8 text-secondary" />
                        </div>
                        <h1 className="font-heading text-3xl font-bold text-primary-foreground">Admin Login</h1>
                        <p className="text-primary-foreground/60 text-sm mt-1">LM Ladies Tailor — Admin Panel</p>
                    </div>

                    <form
                        onSubmit={handleLogin}
                        className="rounded-2xl bg-white/5 backdrop-blur border border-white/10 p-8 space-y-5 shadow-xl"
                    >
                        <div>
                            <label className="block text-sm font-medium text-primary-foreground/80 mb-1.5">Username</label>
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary-foreground/40" />
                                <input
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    required
                                    className="w-full rounded-xl bg-white/10 border border-white/20 pl-10 pr-4 py-3 text-primary-foreground placeholder-primary-foreground/40 focus:outline-none focus:border-secondary transition"
                                    placeholder="Enter username"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-primary-foreground/80 mb-1.5">Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary-foreground/40" />
                                <input
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    className="w-full rounded-xl bg-white/10 border border-white/20 pl-10 pr-10 py-3 text-primary-foreground placeholder-primary-foreground/40 focus:outline-none focus:border-secondary transition"
                                    placeholder="Enter password"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-primary-foreground/40 hover:text-primary-foreground/70"
                                >
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                        </div>
                        <button
                            type="submit"
                            disabled={loginLoading}
                            className="w-full rounded-xl bg-maroon py-3 font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-70 flex items-center justify-center gap-2"
                        >
                            {loginLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                            {loginLoading ? "Signing in..." : "Sign In"}
                        </button>
                    </form>
                </div>
            </main>
        );
    }

    // ── Admin Dashboard / Profile ───────────────────────────────────
    return (
        <main className="min-h-screen bg-background pt-24 pb-16 px-4">
            <div className="container mx-auto max-w-2xl">
                {/* Header */}
                <div className="flex items-center justify-between mb-10">
                    <div>
                        <h1 className="font-heading text-3xl font-bold text-foreground">Admin Profile</h1>
                        <p className="text-muted-foreground text-sm mt-1">Manage your account settings</p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <Link
                            to="/admin/gallery"
                            className="inline-flex items-center gap-2 rounded-xl border border-maroon/30 bg-maroon/5 px-4 py-2 text-sm font-medium text-maroon hover:bg-maroon/10 transition"
                        >
                            🖼️ Gallery Manager
                        </Link>
                        <Link
                            to="/admin/bookings"
                            className="inline-flex items-center gap-2 rounded-xl border border-maroon/30 bg-maroon/5 px-4 py-2 text-sm font-medium text-maroon hover:bg-maroon/10 transition"
                        >
                            📅 Bookings
                            {pendingBookings > 0 && (
                                <span className="inline-flex min-w-[1.25rem] h-5 items-center justify-center rounded-full bg-maroon px-1.5 text-xs font-bold text-primary-foreground">
                                    {pendingBookings}
                                </span>
                            )}
                        </Link>
                        <Link
                            to="/admin/contacts"
                            className="inline-flex items-center gap-2 rounded-xl border border-maroon/30 bg-maroon/5 px-4 py-2 text-sm font-medium text-maroon hover:bg-maroon/10 transition"
                        >
                            💬 Contact Inquiries
                            {pendingContacts > 0 && (
                                <span className="inline-flex min-w-[1.25rem] h-5 items-center justify-center rounded-full bg-maroon px-1.5 text-xs font-bold text-primary-foreground">
                                    {pendingContacts}
                                </span>
                            )}
                        </Link>
                        <button
                            onClick={handleLogout}
                            className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:border-maroon hover:text-maroon transition"
                        >
                            <LogOut className="h-4 w-4" /> Logout
                        </button>
                    </div>
                </div>

                {/* Profile Card */}
                {profile && (
                    <div className="rounded-2xl border border-border bg-card p-6 mb-6">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-maroon/10">
                                <User className="h-7 w-7 text-maroon" />
                            </div>
                            <div>
                                <p className="font-heading text-lg font-semibold text-foreground">{profile.fullName || profile.userName}</p>
                                <p className="text-sm text-muted-foreground">{profile.email}</p>
                                <span className="mt-1 inline-block rounded-full bg-maroon/10 px-2.5 py-0.5 text-xs font-semibold text-maroon">
                                    {profile.roles[0]}
                                </span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Change Password */}
                <div className="rounded-2xl border border-border bg-card p-6">
                    <h2 className="font-heading text-xl font-semibold text-foreground mb-6 flex items-center gap-2">
                        <Key className="h-5 w-5 text-maroon" /> Change Password
                    </h2>
                    <form onSubmit={handleChangePassword} className="space-y-5">
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-1.5">Current Password</label>
                            <input
                                type="password"
                                value={currentPw}
                                onChange={(e) => setCurrentPw(e.target.value)}
                                required
                                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground focus:outline-none focus:border-maroon focus:ring-1 focus:ring-maroon transition"
                                placeholder="Your current password"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-1.5">New Password</label>
                            <input
                                type="password"
                                value={newPw}
                                onChange={(e) => setNewPw(e.target.value)}
                                required
                                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground focus:outline-none focus:border-maroon focus:ring-1 focus:ring-maroon transition"
                                placeholder="New password (min. 6 chars)"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-1.5">Confirm New Password</label>
                            <input
                                type="password"
                                value={confirmPw}
                                onChange={(e) => setConfirmPw(e.target.value)}
                                required
                                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground focus:outline-none focus:border-maroon focus:ring-1 focus:ring-maroon transition"
                                placeholder="Repeat new password"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={pwLoading}
                            className="rounded-full bg-maroon px-8 py-3 font-semibold text-primary-foreground hover:opacity-90 transition disabled:opacity-70 flex items-center gap-2"
                        >
                            {pwLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Key className="h-4 w-4" />}
                            {pwLoading ? "Saving..." : "Update Password"}
                        </button>
                    </form>
                </div>
            </div>
        </main>
    );
};

export default Admin;
