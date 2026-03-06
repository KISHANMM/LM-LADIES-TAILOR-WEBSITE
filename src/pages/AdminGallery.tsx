import React, { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
    Plus, Trash2, Upload, Images, FolderOpen,
    ArrowLeft, Loader2, X, CheckCircle, CheckSquare, Square
} from "lucide-react";
import { isLoggedIn } from "@/lib/auth";
import { apiFetch, API_BASE } from "@/lib/api";
import { toast } from "sonner";

// Normalise backend image URLs — coverPhoto may be a full URL or a relative path
const getImageUrl = (urlOrPath: string): string => {
    if (!urlOrPath) return "";
    try {
        const parsed = new URL(urlOrPath);
        return `${API_BASE}${parsed.pathname}`;
    } catch {
        return `${API_BASE}/${urlOrPath.replace(/^\//, "")}`;
    }
};

interface Album {
    id: number;
    name: string;
    description: string | null;
    photoCount: number;
    coverPhoto: string | null;
    createdAt: string;
}

interface Photo {
    id: number;
    albumId: number;
    fileName: string;
    originalName: string;
    url: string;
    createdAt: string;
}

const AdminGallery = () => {
    const navigate = useNavigate();

    // Redirect if not logged in
    useEffect(() => {
        if (!isLoggedIn()) navigate("/admin");
    }, [navigate]);

    const [albums, setAlbums] = useState<Album[]>([]);
    const [loadingAlbums, setLoadingAlbums] = useState(true);
    const [activeAlbum, setActiveAlbum] = useState<Album | null>(null);
    const [photos, setPhotos] = useState<Photo[]>([]);
    const [loadingPhotos, setLoadingPhotos] = useState(false);

    // Create album form
    const [showCreateAlbum, setShowCreateAlbum] = useState(false);
    const [albumName, setAlbumName] = useState("");
    const [albumDesc, setAlbumDesc] = useState("");
    const [creatingAlbum, setCreatingAlbum] = useState(false);

    // Upload
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [uploadingPhotos, setUploadingPhotos] = useState<string[]>([]);

    // Bulk select
    const [selectMode, setSelectMode] = useState(false);
    const [selectedPhotos, setSelectedPhotos] = useState<Set<number>>(new Set());
    const [bulkDeleting, setBulkDeleting] = useState(false);

    // ── Fetch albums ─────────────────────────────────────────────
    const fetchAlbums = async () => {
        setLoadingAlbums(true);
        try {
            const data = await apiFetch<Album[]>("/api/albums");
            setAlbums(data);
        } catch {
            toast.error("Failed to load albums.");
        } finally {
            setLoadingAlbums(false);
        }
    };

    useEffect(() => { fetchAlbums(); }, []);

    // ── Fetch photos for active album ────────────────────────────
    const fetchPhotos = async (albumId: number) => {
        setLoadingPhotos(true);
        try {
            const data = await apiFetch<Photo[]>(`/api/albums/${albumId}/photos`);
            setPhotos(data);
        } catch {
            toast.error("Failed to load photos.");
        } finally {
            setLoadingPhotos(false);
        }
    };

    const openAlbum = (album: Album) => {
        setActiveAlbum(album);
        fetchPhotos(album.id);
    };

    const backToAlbums = () => {
        setActiveAlbum(null);
        setPhotos([]);
        setSelectMode(false);
        setSelectedPhotos(new Set());
    };

    // ── Create album ─────────────────────────────────────────────
    const handleCreateAlbum = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!albumName.trim()) return;
        setCreatingAlbum(true);
        try {
            await apiFetch("/api/albums", {
                method: "POST",
                json: { name: albumName.trim(), description: albumDesc.trim() || null },
            });
            toast.success(`Album "${albumName}" created!`);
            setAlbumName("");
            setAlbumDesc("");
            setShowCreateAlbum(false);
            fetchAlbums();
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : "Failed to create album.");
        } finally {
            setCreatingAlbum(false);
        }
    };

    // ── Delete album ─────────────────────────────────────────────
    const handleDeleteAlbum = async (album: Album) => {
        if (!confirm(`Delete album "${album.name}" and all its photos? This cannot be undone.`)) return;
        try {
            await apiFetch(`/api/albums/${album.id}`, { method: "DELETE" });
            toast.success("Album deleted.");
            fetchAlbums();
        } catch {
            toast.error("Failed to delete album.");
        }
    };

    // ── Upload photos ────────────────────────────────────────────
    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!activeAlbum || !e.target.files) return;
        const files = Array.from(e.target.files) as File[];
        e.target.value = ""; // reset input

        for (const file of files) {
            const tempId = `${file.name}-${Date.now()}`;
            setUploadingPhotos((prev) => [...prev, tempId]);
            try {
                const formData = new FormData();
                formData.append("file", file);
                const token = localStorage.getItem("lm_admin_token");
                const res = await fetch(`${API_BASE}/api/albums/${activeAlbum.id}/photos`, {
                    method: "POST",
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                    body: formData,
                });
                if (!res.ok) {
                    const err = await res.json().catch(() => ({ message: res.statusText }));
                    throw new Error(err?.message);
                }
                toast.success(`"${file.name}" uploaded!`);
                fetchPhotos(activeAlbum.id);
                fetchAlbums();
            } catch (err: unknown) {
                toast.error(`Failed to upload "${file.name}": ${err instanceof Error ? err.message : "Error"}`);
            } finally {
                setUploadingPhotos((prev) => prev.filter((id) => id !== tempId));
            }
        }
    };

    // ── Delete photo (single) ────────────────────────────────────
    const handleDeletePhoto = async (photo: Photo) => {
        if (!confirm("Delete this photo?")) return;
        try {
            await apiFetch(`/api/photos/${photo.id}`, { method: "DELETE" });
            toast.success("Photo deleted.");
            setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
            fetchAlbums();
        } catch {
            toast.error("Failed to delete photo.");
        }
    };

    // ── Bulk delete photos ───────────────────────────────────────
    const togglePhotoSelection = (photoId: number) => {
        setSelectedPhotos((prev) => {
            const next = new Set(prev);
            if (next.has(photoId)) {
                next.delete(photoId);
            } else {
                next.add(photoId);
            }
            return next;
        });
    };

    const toggleSelectAll = () => {
        if (selectedPhotos.size === photos.length) {
            setSelectedPhotos(new Set());
        } else {
            setSelectedPhotos(new Set(photos.map((p) => p.id)));
        }
    };

    const handleBulkDelete = async () => {
        if (selectedPhotos.size === 0) return;
        if (!confirm(`Delete ${selectedPhotos.size} selected photo${selectedPhotos.size > 1 ? "s" : ""}? This cannot be undone.`)) return;
        setBulkDeleting(true);
        try {
            const res = await apiFetch<{ deleted: number }>("/api/photos/bulk-delete", {
                method: "POST",
                json: { photoIds: Array.from(selectedPhotos) },
            });
            toast.success(`${res.deleted} photo${res.deleted > 1 ? "s" : ""} deleted.`);
            setPhotos((prev) => prev.filter((p) => !selectedPhotos.has(p.id)));
            setSelectedPhotos(new Set());
            setSelectMode(false);
            fetchAlbums();
        } catch {
            toast.error("Failed to delete selected photos.");
        } finally {
            setBulkDeleting(false);
        }
    };

    const exitSelectMode = () => {
        setSelectMode(false);
        setSelectedPhotos(new Set());
    };

    // ── Render: Albums List ──────────────────────────────────────
    if (!activeAlbum) {
        return (
            <main className="min-h-screen bg-background pt-24 pb-16 px-4">
                <div className="container mx-auto max-w-5xl">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h1 className="font-heading text-3xl font-bold text-foreground flex items-center gap-2">
                                <Images className="h-7 w-7 text-maroon" /> Gallery Manager
                            </h1>
                            <p className="text-muted-foreground text-sm mt-1">Manage your photo albums</p>
                        </div>
                        <div className="flex gap-3">
                            <Link
                                to="/admin"
                                className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm text-muted-foreground hover:border-maroon hover:text-maroon transition"
                            >
                                <ArrowLeft className="h-4 w-4" /> Profile
                            </Link>
                            <button
                                onClick={() => setShowCreateAlbum(true)}
                                className="inline-flex items-center gap-2 rounded-xl bg-maroon px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 transition"
                            >
                                <Plus className="h-4 w-4" /> New Album
                            </button>
                        </div>
                    </div>

                    {/* Create Album Modal */}
                    {showCreateAlbum && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/60 px-4">
                            <div className="w-full max-w-md rounded-2xl bg-card border border-border p-6 shadow-xl">
                                <div className="flex items-center justify-between mb-5">
                                    <h2 className="font-heading text-xl font-semibold text-foreground">Create New Album</h2>
                                    <button onClick={() => setShowCreateAlbum(false)} className="text-muted-foreground hover:text-foreground">
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>
                                <form onSubmit={handleCreateAlbum} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-foreground mb-1.5">Album Name *</label>
                                        <input
                                            type="text"
                                            value={albumName}
                                            onChange={(e) => setAlbumName(e.target.value)}
                                            required
                                            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground focus:outline-none focus:border-maroon focus:ring-1 focus:ring-maroon transition"
                                            placeholder="e.g. Bridal 2026"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-foreground mb-1.5">Description</label>
                                        <textarea
                                            value={albumDesc}
                                            onChange={(e) => setAlbumDesc(e.target.value)}
                                            rows={3}
                                            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground focus:outline-none focus:border-maroon resize-none transition"
                                            placeholder="Optional description..."
                                        />
                                    </div>
                                    <div className="flex gap-3 pt-1">
                                        <button
                                            type="button"
                                            onClick={() => setShowCreateAlbum(false)}
                                            className="flex-1 rounded-full border border-border py-3 text-sm font-semibold text-muted-foreground hover:border-maroon hover:text-maroon transition"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={creatingAlbum}
                                            className="flex-1 rounded-full bg-maroon py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-70 flex items-center justify-center gap-2 transition"
                                        >
                                            {creatingAlbum ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                                            {creatingAlbum ? "Creating..." : "Create Album"}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}

                    {/* Albums Grid */}
                    {loadingAlbums ? (
                        <div className="flex justify-center py-24">
                            <div className="h-10 w-10 animate-spin rounded-full border-4 border-maroon border-t-transparent" />
                        </div>
                    ) : albums.length === 0 ? (
                        <div className="text-center py-24">
                            <FolderOpen className="h-14 w-14 text-muted-foreground/30 mx-auto mb-4" />
                            <p className="text-muted-foreground text-lg">No albums yet.</p>
                            <p className="text-muted-foreground/60 text-sm">Click "New Album" to create your first one.</p>
                        </div>
                    ) : (
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                            {albums.map((album) => (
                                <div
                                    key={album.id}
                                    className="group rounded-2xl border border-border bg-card overflow-hidden hover:border-maroon/40 transition-all"
                                >
                                    {/* Cover */}
                                    <div
                                        className="relative aspect-video cursor-pointer overflow-hidden bg-muted"
                                        onClick={() => openAlbum(album)}
                                    >
                                        {album.coverPhoto ? (
                                            <img
                                                src={getImageUrl(album.coverPhoto)}
                                                alt={album.name}
                                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                            />
                                        ) : (
                                            <div className="flex h-full items-center justify-center">
                                                <Images className="h-10 w-10 text-muted-foreground/30" />
                                            </div>
                                        )}
                                        <div className="absolute inset-0 bg-gradient-to-t from-midnight/60 to-transparent" />
                                        <span className="absolute bottom-2 right-2 rounded-full bg-black/50 px-2 py-0.5 text-xs text-white backdrop-blur">
                                            {album.photoCount} photos
                                        </span>
                                    </div>

                                    {/* Info row */}
                                    <div className="flex items-center justify-between p-4">
                                        <div
                                            className="flex-1 cursor-pointer"
                                            onClick={() => openAlbum(album)}
                                        >
                                            <p className="font-semibold text-foreground truncate">{album.name}</p>
                                            {album.description && (
                                                <p className="text-xs text-muted-foreground mt-0.5 truncate">{album.description}</p>
                                            )}
                                        </div>
                                        <button
                                            onClick={() => handleDeleteAlbum(album)}
                                            className="ml-3 rounded-lg p-2 text-muted-foreground hover:bg-red-50 hover:text-red-500 transition"
                                            title="Delete album"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </main>
        );
    }

    // ── Render: Photos inside an album ───────────────────────────
    return (
        <main className="min-h-screen bg-background pt-24 pb-16 px-4">
            <div className="container mx-auto max-w-5xl">
                {/* Header */}
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={backToAlbums}
                            className="rounded-xl border border-border p-2 text-muted-foreground hover:border-maroon hover:text-maroon transition"
                        >
                            <ArrowLeft className="h-5 w-5" />
                        </button>
                        <div>
                            <h1 className="font-heading text-2xl font-bold text-foreground">{activeAlbum.name}</h1>
                            <p className="text-muted-foreground text-sm">{photos.length} photos</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        {/* Select mode toggle */}
                        {photos.length > 0 && (
                            selectMode ? (
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={toggleSelectAll}
                                        className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm text-muted-foreground hover:border-maroon hover:text-maroon transition"
                                    >
                                        {selectedPhotos.size === photos.length ? (
                                            <><CheckSquare className="h-4 w-4" /> Deselect All</>
                                        ) : (
                                            <><Square className="h-4 w-4" /> Select All</>
                                        )}
                                    </button>
                                    {selectedPhotos.size > 0 && (
                                        <button
                                            onClick={handleBulkDelete}
                                            disabled={bulkDeleting}
                                            className="inline-flex items-center gap-2 rounded-xl bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-70 transition"
                                        >
                                            {bulkDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                                            Delete {selectedPhotos.size}
                                        </button>
                                    )}
                                    <button
                                        onClick={exitSelectMode}
                                        className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm text-muted-foreground hover:border-maroon hover:text-maroon transition"
                                    >
                                        <X className="h-4 w-4" /> Cancel
                                    </button>
                                </div>
                            ) : (
                                <button
                                    onClick={() => setSelectMode(true)}
                                    className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm text-muted-foreground hover:border-maroon hover:text-maroon transition"
                                >
                                    <CheckSquare className="h-4 w-4" /> Select
                                </button>
                            )
                        )}
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploadingPhotos.length > 0}
                            className="inline-flex items-center gap-2 rounded-xl bg-maroon px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-70 transition"
                        >
                            {uploadingPhotos.length > 0
                                ? <Loader2 className="h-4 w-4 animate-spin" />
                                : <Upload className="h-4 w-4" />}
                            {uploadingPhotos.length > 0 ? `Uploading ${uploadingPhotos.length}...` : "Upload Photos"}
                        </button>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={handleFileChange}
                        />
                    </div>
                </div>

                {/* Photos Grid */}
                {loadingPhotos ? (
                    <div className="flex justify-center py-24">
                        <div className="h-10 w-10 animate-spin rounded-full border-4 border-maroon border-t-transparent" />
                    </div>
                ) : photos.length === 0 && uploadingPhotos.length === 0 ? (
                    <div
                        className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border p-20 cursor-pointer hover:border-maroon/50 transition"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <Upload className="h-12 w-12 text-muted-foreground/40 mb-3" />
                        <p className="text-muted-foreground font-medium">Click to upload photos</p>
                        <p className="text-muted-foreground/60 text-sm mt-1">JPG, PNG, WebP, GIF — auto-converted to WebP</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                        {/* Uploading placeholders */}
                        {uploadingPhotos.map((id) => (
                            <div key={id} className="aspect-square rounded-xl bg-muted flex items-center justify-center">
                                <Loader2 className="h-8 w-8 animate-spin text-maroon" />
                            </div>
                        ))}
                        {/* Actual photos */}
                        {photos.map((photo) => {
                            const isSelected = selectedPhotos.has(photo.id);
                            return (
                                <div
                                    key={photo.id}
                                    className={`group relative aspect-square rounded-xl overflow-hidden bg-muted ${selectMode ? "cursor-pointer" : ""
                                        } ${isSelected ? "ring-3 ring-maroon ring-offset-2" : ""}`}
                                    onClick={selectMode ? () => togglePhotoSelection(photo.id) : undefined}
                                >
                                    <img
                                        src={photo.url}
                                        alt={photo.originalName}
                                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                    />
                                    {selectMode ? (
                                        /* Selection checkbox overlay */
                                        <div className="absolute top-2 left-2 z-10">
                                            <div className={`flex h-7 w-7 items-center justify-center rounded-md border-2 transition-all ${isSelected
                                                ? "bg-maroon border-maroon text-white"
                                                : "bg-white/80 border-gray-300 text-transparent backdrop-blur-sm"
                                                }`}>
                                                <CheckCircle className="h-4 w-4" />
                                            </div>
                                        </div>
                                    ) : (
                                        /* Single delete hover overlay */
                                        <div className="absolute inset-0 bg-midnight/0 group-hover:bg-midnight/50 transition-all flex items-center justify-center">
                                            <button
                                                onClick={() => handleDeletePhoto(photo)}
                                                className="opacity-0 group-hover:opacity-100 rounded-full bg-red-500/90 p-2.5 text-white transition hover:bg-red-600"
                                                title="Delete photo"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    )}
                                    <p className="absolute bottom-0 left-0 right-0 bg-midnight/60 text-white text-xs px-2 py-1 truncate translate-y-full group-hover:translate-y-0 transition-transform">
                                        {photo.originalName}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </main>
    );
};

export default AdminGallery;
