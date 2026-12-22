import React, { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
    Plus, Trash2, Upload, Images, FolderOpen, ArrowLeft, Loader2, X,
    CheckCircle, CheckSquare, Square, Star, RefreshCw, GripVertical,
    ChevronLeft, ChevronRight, Layers, Pencil, ImagePlus, RotateCcw
} from "lucide-react";
import { isLoggedIn } from "@/lib/auth";
import { API_BASE, apiFetch, getImageUrl } from "@/lib/api";
import { toast } from "sonner";

interface Album {
    id: number;
    name: string;
    description: string | null;
    photoCount: number;
    itemCount?: number;
    coverPhoto: string | null;
    hasCustomCover?: boolean;
    createdAt: string;
}

interface Photo {
    id: number;
    albumId: number;
    itemId?: number | null;
    sortOrder?: number;
    fileName: string;
    originalName: string;
    url: string;
    thumbnailUrl?: string;
    createdAt: string;
}

interface GalleryItem {
    id: number;
    albumId: number;
    title: string | null;
    primaryImageId: number | null;
    coverImage: Photo | null;
    images: Photo[];
    imageCount: number;
    createdAt: string;
    updatedAt: string;
}

interface PendingFile {
    tempId: string;
    file: File;
    previewUrl: string;
}

const IMAGE_ACCEPT = "image/*,.heic,.heif,.avif,.webp,.jfif,.bmp,.tiff,.tif,.svg";
const UPLOAD_BATCH_SIZE = 3;

function reorderArray<T>(list: T[], fromIndex: number, toIndex: number): T[] {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= list.length || toIndex >= list.length) {
        return list;
    }
    const next = [...list];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    return next;
}

const AdminGallery = () => {
    const navigate = useNavigate();

    useEffect(() => {
        if (!isLoggedIn()) navigate("/admin");
    }, [navigate]);

    const [albums, setAlbums] = useState<Album[]>([]);
    const [loadingAlbums, setLoadingAlbums] = useState(true);
    const [activeAlbum, setActiveAlbum] = useState<Album | null>(null);
    const [items, setItems] = useState<GalleryItem[]>([]);
    const [loadingItems, setLoadingItems] = useState(false);

    // Create album modal
    const [showCreateAlbum, setShowCreateAlbum] = useState(false);
    const [albumName, setAlbumName] = useState("");
    const [albumDesc, setAlbumDesc] = useState("");
    const [creatingAlbum, setCreatingAlbum] = useState(false);

    // Album cover modal
    const [coverAlbum, setCoverAlbum] = useState<Album | null>(null);
    const [coverAlbumPhotos, setCoverAlbumPhotos] = useState<Photo[]>([]);
    const [loadingCoverPhotos, setLoadingCoverPhotos] = useState(false);
    const [updatingAlbumCover, setUpdatingAlbumCover] = useState(false);
    const albumCoverInputRef = useRef<HTMLInputElement>(null);

    // Bulk select items
    const [selectMode, setSelectMode] = useState(false);
    const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());
    const [bulkDeleting, setBulkDeleting] = useState(false);

    // Create Design (multi-image) modal
    const [showCreateDesign, setShowCreateDesign] = useState(false);
    const [designTitle, setDesignTitle] = useState("");
    const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
    const [pendingPrimaryIdx, setPendingPrimaryIdx] = useState(0);
    const [creatingDesign, setCreatingDesign] = useState(false);
    const [createDragIdx, setCreateDragIdx] = useState<number | null>(null);
    const createFileInputRef = useRef<HTMLInputElement>(null);

    // Edit Design modal
    const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
    const [editTitle, setEditTitle] = useState("");
    const [editImages, setEditImages] = useState<Photo[]>([]);
    const [editPrimaryId, setEditPrimaryId] = useState<number | null>(null);
    const [editDragIdx, setEditDragIdx] = useState<number | null>(null);
    const [savingEdit, setSavingEdit] = useState(false);
    const [addingImages, setAddingImages] = useState(false);
    const [replacingPhotoId, setReplacingPhotoId] = useState<number | null>(null);
    const [deletingPhotoId, setDeletingPhotoId] = useState<number | null>(null);
    const addMoreInputRef = useRef<HTMLInputElement>(null);
    const replaceInputRef = useRef<HTMLInputElement>(null);
    const replaceTargetPhotoIdRef = useRef<number | null>(null);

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

    useEffect(() => {
        fetchAlbums();
    }, []);

    // ── Fetch gallery items for active album ─────────────────────
    const fetchItems = async (albumId: number) => {
        setLoadingItems(true);
        try {
            const data = await apiFetch<GalleryItem[]>(`/api/albums/${albumId}/items`);
            setItems(data);
        } catch {
            toast.error("Failed to load gallery designs.");
        } finally {
            setLoadingItems(false);
        }
    };

    const openAlbum = (album: Album) => {
        setActiveAlbum(album);
        fetchItems(album.id);
    };

    const backToAlbums = () => {
        setActiveAlbum(null);
        setItems([]);
        setSelectMode(false);
        setSelectedItems(new Set());
    };

    // ── Create / Delete album ────────────────────────────────────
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

    const handleDeleteAlbum = async (album: Album) => {
        if (!confirm(`Delete album "${album.name}" and all its designs? This cannot be undone.`)) return;
        try {
            await apiFetch(`/api/albums/${album.id}`, { method: "DELETE" });
            toast.success("Album deleted.");
            fetchAlbums();
        } catch {
            toast.error("Failed to delete album.");
        }
    };

    // ── Album Cover Photo Management ─────────────────────────────
    const openAlbumCoverModal = async (album: Album) => {
        setCoverAlbum(album);
        setCoverAlbumPhotos([]);
        setLoadingCoverPhotos(true);
        try {
            const albumItems = await apiFetch<GalleryItem[]>(`/api/albums/${album.id}/items`);
            const allPhotos = albumItems.flatMap((it) => it.images);
            setCoverAlbumPhotos(allPhotos);
        } catch {
            toast.error("Failed to load album photos.");
        } finally {
            setLoadingCoverPhotos(false);
        }
    };

    const handleUploadAlbumCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!coverAlbum || !file) return;

        setUpdatingAlbumCover(true);
        try {
            const formData = new FormData();
            formData.append("file", file);
            const token = localStorage.getItem("lm_admin_token");
            const res = await fetch(`${API_BASE}/api/albums/${coverAlbum.id}/cover`, {
                method: "PUT",
                headers: token ? { Authorization: `Bearer ${token}` } : {},
                body: formData,
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({ message: res.statusText }));
                throw new Error(err?.detail || err?.message || res.statusText);
            }
            const updated = (await res.json()) as Album;
            setAlbums((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
            setCoverAlbum(updated);
            toast.success(`Cover photo updated for "${updated.name}"!`);
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : "Failed to upload album cover.");
        } finally {
            setUpdatingAlbumCover(false);
        }
    };

    const handleSelectAlbumCoverPhoto = async (photoId: number) => {
        if (!coverAlbum) return;
        setUpdatingAlbumCover(true);
        try {
            const updated = await apiFetch<Album>(`/api/albums/${coverAlbum.id}`, {
                method: "PATCH",
                json: { coverPhotoId: photoId },
            });
            setAlbums((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
            setCoverAlbum(updated);
            toast.success(`Cover photo updated for "${updated.name}"!`);
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : "Failed to set album cover.");
        } finally {
            setUpdatingAlbumCover(false);
        }
    };

    const handleClearAlbumCover = async () => {
        if (!coverAlbum) return;
        setUpdatingAlbumCover(true);
        try {
            const updated = await apiFetch<Album>(`/api/albums/${coverAlbum.id}`, {
                method: "PATCH",
                json: { clearCover: true },
            });
            setAlbums((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
            setCoverAlbum(updated);
            toast.success("Album cover reset to automatic.");
        } catch {
            toast.error("Failed to reset album cover.");
        } finally {
            setUpdatingAlbumCover(false);
        }
    };

    // ── Create Design (Multi-Image) ──────────────────────────────
    const resetCreateDesign = () => {
        pendingFiles.forEach((pf) => URL.revokeObjectURL(pf.previewUrl));
        setPendingFiles([]);
        setDesignTitle("");
        setPendingPrimaryIdx(0);
        setShowCreateDesign(false);
    };

    const handleAddPendingFiles = (filesList: FileList | null) => {
        if (!filesList || filesList.length === 0) return;
        const additions: PendingFile[] = Array.from(filesList).map((file, idx) => ({
            tempId: `${file.name}-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
            file,
            previewUrl: URL.createObjectURL(file),
        }));
        setPendingFiles((prev) => [...prev, ...additions]);
    };

    const removePendingFile = (idx: number) => {
        setPendingFiles((prev) => {
            const target = prev[idx];
            if (target) URL.revokeObjectURL(target.previewUrl);
            const next = prev.filter((_, i) => i !== idx);
            if (pendingPrimaryIdx === idx) {
                setPendingPrimaryIdx(0);
            } else if (pendingPrimaryIdx > idx) {
                setPendingPrimaryIdx((p) => Math.max(0, p - 1));
            }
            return next;
        });
    };

    const movePendingFile = (fromIdx: number, toIdx: number) => {
        setPendingFiles((prev) => {
            const next = reorderArray(prev, fromIdx, toIdx);
            if (pendingPrimaryIdx === fromIdx) {
                setPendingPrimaryIdx(toIdx);
            } else if (fromIdx < pendingPrimaryIdx && toIdx >= pendingPrimaryIdx) {
                setPendingPrimaryIdx((p) => p - 1);
            } else if (fromIdx > pendingPrimaryIdx && toIdx <= pendingPrimaryIdx) {
                setPendingPrimaryIdx((p) => p + 1);
            }
            return next;
        });
    };

    const uploadFilesRequest = async (url: string, files: File[], extraFields?: Record<string, string>): Promise<GalleryItem> => {
        const formData = new FormData();
        files.forEach((f) => formData.append("files", f));
        if (extraFields) {
            Object.entries(extraFields).forEach(([k, v]) => formData.append(k, v));
        }
        const token = localStorage.getItem("lm_admin_token");
        const res = await fetch(`${API_BASE}${url}`, {
            method: "POST",
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            body: formData,
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({ message: res.statusText }));
            throw new Error(err?.detail || err?.message || res.statusText);
        }
        return res.json() as Promise<GalleryItem>;
    };

    const handleCreateDesignSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeAlbum || pendingFiles.length === 0) {
            toast.error("Please add at least 1 photograph.");
            return;
        }
        setCreatingDesign(true);
        try {
            const allFiles = pendingFiles.map((p) => p.file);
            const firstBatch = allFiles.slice(0, UPLOAD_BATCH_SIZE);
            const firstBatchPrimary = pendingPrimaryIdx < firstBatch.length ? pendingPrimaryIdx : 0;

            let created = await uploadFilesRequest(
                `/api/albums/${activeAlbum.id}/items`,
                firstBatch,
                {
                    ...(designTitle.trim() ? { title: designTitle.trim() } : {}),
                    primaryIndex: String(firstBatchPrimary),
                }
            );

            // Upload remaining images in batches so large sets never hit a single-request timeout
            for (let offset = UPLOAD_BATCH_SIZE; offset < allFiles.length; offset += UPLOAD_BATCH_SIZE) {
                const batch = allFiles.slice(offset, offset + UPLOAD_BATCH_SIZE);
                created = await uploadFilesRequest(`/api/items/${created.id}/images`, batch);
            }

            // If primary image was in a later batch, update primaryImageId now
            if (pendingPrimaryIdx >= UPLOAD_BATCH_SIZE && created.images[pendingPrimaryIdx]) {
                created = await apiFetch<GalleryItem>(`/api/items/${created.id}`, {
                    method: "PATCH",
                    json: { primaryImageId: created.images[pendingPrimaryIdx].id },
                });
            }

            toast.success(`Design added with ${created.imageCount} photo${created.imageCount > 1 ? "s" : ""}!`);
            resetCreateDesign();
            fetchItems(activeAlbum.id);
            fetchAlbums();
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : "Failed to upload design.");
        } finally {
            setCreatingDesign(false);
        }
    };

    // ── Edit Design Modal ────────────────────────────────────────
    const openEditModal = (item: GalleryItem) => {
        setEditingItem(item);
        setEditTitle(item.title || "");
        setEditImages(item.images);
        setEditPrimaryId(item.primaryImageId ?? item.images[0]?.id ?? null);
    };

    const closeEditModal = () => {
        setEditingItem(null);
        setEditTitle("");
        setEditImages([]);
        setEditPrimaryId(null);
    };

    const syncItemState = (updated: GalleryItem) => {
        setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
        setEditingItem(updated);
        setEditTitle(updated.title || "");
        setEditImages(updated.images);
        setEditPrimaryId(updated.primaryImageId ?? updated.images[0]?.id ?? null);
    };

    const handleSaveEdit = async () => {
        if (!editingItem || editImages.length === 0) return;
        setSavingEdit(true);
        try {
            const updated = await apiFetch<GalleryItem>(`/api/items/${editingItem.id}`, {
                method: "PATCH",
                json: {
                    title: editTitle.trim(),
                    primaryImageId: editPrimaryId ?? editImages[0].id,
                    imageOrder: editImages.map((img) => img.id),
                },
            });
            syncItemState(updated);
            toast.success("Design changes saved!");
            fetchAlbums();
            closeEditModal();
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : "Failed to save changes.");
        } finally {
            setSavingEdit(false);
        }
    };

    const handleAddMoreToItem = async (filesList: FileList | null) => {
        if (!editingItem || !filesList || filesList.length === 0) return;
        const files = Array.from(filesList);
        setAddingImages(true);
        try {
            let updated = editingItem;
            for (let i = 0; i < files.length; i += UPLOAD_BATCH_SIZE) {
                const batch = files.slice(i, i + UPLOAD_BATCH_SIZE);
                updated = await uploadFilesRequest(`/api/items/${editingItem.id}/images`, batch);
            }
            syncItemState(updated);
            toast.success(`Added ${files.length} photo${files.length > 1 ? "s" : ""}!`);
            fetchAlbums();
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : "Failed to add photos.");
        } finally {
            setAddingImages(false);
        }
    };

    const triggerReplaceImage = (photoId: number) => {
        replaceTargetPhotoIdRef.current = photoId;
        replaceInputRef.current?.click();
    };

    const handleReplaceFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        const photoId = replaceTargetPhotoIdRef.current;
        e.target.value = "";
        if (!editingItem || !file || photoId === null) return;

        setReplacingPhotoId(photoId);
        try {
            const formData = new FormData();
            formData.append("file", file);
            const token = localStorage.getItem("lm_admin_token");
            const res = await fetch(`${API_BASE}/api/items/${editingItem.id}/images/${photoId}/replace`, {
                method: "PUT",
                headers: token ? { Authorization: `Bearer ${token}` } : {},
                body: formData,
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({ message: res.statusText }));
                throw new Error(err?.detail || err?.message || res.statusText);
            }
            const updated = (await res.json()) as GalleryItem;
            syncItemState(updated);
            toast.success("Photo replaced!");
            fetchAlbums();
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : "Failed to replace photo.");
        } finally {
            setReplacingPhotoId(null);
            replaceTargetPhotoIdRef.current = null;
        }
    };

    const handleDeleteItemImage = async (photoId: number) => {
        if (!editingItem) return;
        if (editImages.length <= 1) {
            toast.error("A design must have at least 1 photo. Replace it or delete the design instead.");
            return;
        }
        if (!confirm("Remove this photo from the design?")) return;
        setDeletingPhotoId(photoId);
        try {
            const updated = await apiFetch<GalleryItem>(`/api/items/${editingItem.id}/images/${photoId}`, {
                method: "DELETE",
            });
            syncItemState(updated);
            toast.success("Photo removed.");
            fetchAlbums();
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : "Failed to remove photo.");
        } finally {
            setDeletingPhotoId(null);
        }
    };

    // ── Delete / Bulk Delete Designs ─────────────────────────────
    const handleDeleteItem = async (item: GalleryItem) => {
        if (!confirm(`Delete this design and all ${item.imageCount} photo${item.imageCount > 1 ? "s" : ""}? This cannot be undone.`)) {
            return;
        }
        try {
            await apiFetch(`/api/items/${item.id}`, { method: "DELETE" });
            toast.success("Design deleted.");
            setItems((prev) => prev.filter((it) => it.id !== item.id));
            fetchAlbums();
        } catch {
            toast.error("Failed to delete design.");
        }
    };

    const toggleItemSelection = (itemId: number) => {
        setSelectedItems((prev) => {
            const next = new Set(prev);
            if (next.has(itemId)) next.delete(itemId);
            else next.add(itemId);
            return next;
        });
    };

    const toggleSelectAll = () => {
        if (selectedItems.size === items.length) {
            setSelectedItems(new Set());
        } else {
            setSelectedItems(new Set(items.map((it) => it.id)));
        }
    };

    const handleBulkDelete = async () => {
        if (selectedItems.size === 0) return;
        if (!confirm(`Delete ${selectedItems.size} selected design${selectedItems.size > 1 ? "s" : ""}? This cannot be undone.`)) {
            return;
        }
        setBulkDeleting(true);
        try {
            const res = await apiFetch<{ deleted: number }>("/api/items/bulk-delete", {
                method: "POST",
                json: { itemIds: Array.from(selectedItems) },
            });
            toast.success(`${res.deleted} design${res.deleted > 1 ? "s" : ""} deleted.`);
            setItems((prev) => prev.filter((it) => !selectedItems.has(it.id)));
            setSelectedItems(new Set());
            setSelectMode(false);
            fetchAlbums();
        } catch {
            toast.error("Failed to delete selected designs.");
        } finally {
            setBulkDeleting(false);
        }
    };

    const exitSelectMode = () => {
        setSelectMode(false);
        setSelectedItems(new Set());
    };

    // ── Render: Albums List ──────────────────────────────────────
    if (!activeAlbum) {
        return (
            <main className="min-h-screen bg-background pt-24 pb-16 px-4">
                <div className="container mx-auto max-w-5xl">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h1 className="font-heading text-3xl font-bold text-foreground flex items-center gap-2">
                                <Images className="h-7 w-7 text-maroon" /> Gallery Manager
                            </h1>
                            <p className="text-muted-foreground text-sm mt-1">Manage your photo albums and multi-image blouse designs</p>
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
                            {albums.map((album) => {
                                const designCount = album.itemCount ?? album.photoCount;
                                return (
                                    <div
                                        key={album.id}
                                        className="group rounded-2xl border border-border bg-card overflow-hidden hover:border-maroon/40 transition-all"
                                    >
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
                                            <span className="absolute bottom-2 right-2 rounded-full bg-black/50 px-2.5 py-0.5 text-xs text-white backdrop-blur">
                                                {designCount} {designCount === 1 ? "design" : "designs"}
                                            </span>
                                        </div>

                                        <div className="flex items-center justify-between p-4">
                                            <div className="flex-1 cursor-pointer min-w-0" onClick={() => openAlbum(album)}>
                                                <p className="font-semibold text-foreground truncate">{album.name}</p>
                                                {album.description && (
                                                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{album.description}</p>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-1 ml-2">
                                                <button
                                                    onClick={() => openAlbumCoverModal(album)}
                                                    className="rounded-lg p-2 text-muted-foreground hover:bg-maroon/10 hover:text-maroon transition"
                                                    title="Choose album cover photo"
                                                >
                                                    <ImagePlus className="h-4 w-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteAlbum(album)}
                                                    className="rounded-lg p-2 text-muted-foreground hover:bg-red-50 hover:text-red-500 transition"
                                                    title="Delete album"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Album Cover Modal */}
                    {coverAlbum && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/70 p-4 overflow-y-auto">
                            <div className="w-full max-w-2xl rounded-2xl bg-card border border-border p-6 shadow-2xl my-8 max-h-[90vh] flex flex-col">
                                <div className="flex items-center justify-between mb-4">
                                    <div>
                                        <h2 className="font-heading text-xl font-semibold text-foreground">
                                            Album Cover: {coverAlbum.name}
                                        </h2>
                                        <p className="text-xs text-muted-foreground mt-0.5">
                                            Upload a dedicated cover photo for this album folder, or pick any existing photo from inside it.
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => setCoverAlbum(null)}
                                        disabled={updatingAlbumCover}
                                        className="text-muted-foreground hover:text-foreground"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>

                                <input
                                    ref={albumCoverInputRef}
                                    type="file"
                                    accept={IMAGE_ACCEPT}
                                    className="hidden"
                                    onChange={handleUploadAlbumCover}
                                />

                                {/* Current cover + actions */}
                                <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-border bg-background p-4 mb-4">
                                    <div className="w-36 aspect-video rounded-lg overflow-hidden bg-muted shrink-0 border border-border">
                                        {coverAlbum.coverPhoto ? (
                                            <img
                                                src={getImageUrl(coverAlbum.coverPhoto)}
                                                alt={coverAlbum.name}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full items-center justify-center">
                                                <Images className="h-6 w-6 text-muted-foreground/40" />
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1 flex flex-wrap gap-2 justify-center sm:justify-start">
                                        <button
                                            type="button"
                                            disabled={updatingAlbumCover}
                                            onClick={() => albumCoverInputRef.current?.click()}
                                            className="inline-flex items-center gap-2 rounded-xl bg-maroon px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60 transition"
                                        >
                                            {updatingAlbumCover ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                                            Upload Cover Photo
                                        </button>
                                        {coverAlbum.hasCustomCover && (
                                            <button
                                                type="button"
                                                disabled={updatingAlbumCover}
                                                onClick={handleClearAlbumCover}
                                                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-sm text-muted-foreground hover:border-maroon hover:text-maroon disabled:opacity-60 transition"
                                            >
                                                <RotateCcw className="h-4 w-4" />
                                                Reset to Auto
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Pick from existing photos in this album */}
                                <p className="text-sm font-medium text-foreground mb-2">
                                    Or pick from photos inside "{coverAlbum.name}"
                                </p>
                                <div className="flex-1 overflow-y-auto pr-1 min-h-[120px]">
                                    {loadingCoverPhotos ? (
                                        <div className="flex justify-center py-10">
                                            <Loader2 className="h-6 w-6 animate-spin text-maroon" />
                                        </div>
                                    ) : coverAlbumPhotos.length === 0 ? (
                                        <p className="text-xs text-muted-foreground py-6 text-center">
                                            No photos inside this album yet — you can still upload a custom cover photo above.
                                        </p>
                                    ) : (
                                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                                            {coverAlbumPhotos.map((photo) => (
                                                <button
                                                    key={photo.id}
                                                    type="button"
                                                    disabled={updatingAlbumCover}
                                                    onClick={() => handleSelectAlbumCoverPhoto(photo.id)}
                                                    className="group relative aspect-square rounded-xl overflow-hidden border border-border hover:border-maroon hover:ring-2 hover:ring-maroon transition"
                                                >
                                                    <img
                                                        src={getImageUrl(photo.thumbnailUrl || photo.url)}
                                                        alt={photo.originalName}
                                                        className="h-full w-full object-cover"
                                                    />
                                                    <span className="absolute inset-0 bg-midnight/0 group-hover:bg-midnight/35 transition flex items-center justify-center">
                                                        <span className="opacity-0 group-hover:opacity-100 rounded-full bg-maroon px-2.5 py-1 text-[11px] font-semibold text-white">
                                                            Use as Cover
                                                        </span>
                                                    </span>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </main>
        );
    }

    // ── Render: Designs inside an album ──────────────────────────
    return (
        <main className="min-h-screen bg-background pt-24 pb-16 px-4">
            <div className="container mx-auto max-w-5xl">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={backToAlbums}
                            className="rounded-xl border border-border p-2 text-muted-foreground hover:border-maroon hover:text-maroon transition"
                        >
                            <ArrowLeft className="h-5 w-5" />
                        </button>
                        <div>
                            <h1 className="font-heading text-2xl font-bold text-foreground">{activeAlbum.name}</h1>
                            <p className="text-muted-foreground text-sm">
                                {items.length} {items.length === 1 ? "design" : "designs"}
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        {items.length > 0 && (
                            selectMode ? (
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={toggleSelectAll}
                                        className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm text-muted-foreground hover:border-maroon hover:text-maroon transition"
                                    >
                                        {selectedItems.size === items.length ? (
                                            <><CheckSquare className="h-4 w-4" /> Deselect All</>
                                        ) : (
                                            <><Square className="h-4 w-4" /> Select All</>
                                        )}
                                    </button>
                                    {selectedItems.size > 0 && (
                                        <button
                                            onClick={handleBulkDelete}
                                            disabled={bulkDeleting}
                                            className="inline-flex items-center gap-2 rounded-xl bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-70 transition"
                                        >
                                            {bulkDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                                            Delete {selectedItems.size}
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
                            onClick={() => setShowCreateDesign(true)}
                            className="inline-flex items-center gap-2 rounded-xl bg-maroon px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition"
                        >
                            <Plus className="h-4 w-4" /> Add Design
                        </button>
                    </div>
                </div>

                {/* Designs Grid */}
                {loadingItems ? (
                    <div className="flex justify-center py-24">
                        <div className="h-10 w-10 animate-spin rounded-full border-4 border-maroon border-t-transparent" />
                    </div>
                ) : items.length === 0 ? (
                    <div
                        className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border p-20 cursor-pointer hover:border-maroon/50 transition"
                        onClick={() => setShowCreateDesign(true)}
                    >
                        <Upload className="h-12 w-12 text-muted-foreground/40 mb-3" />
                        <p className="text-muted-foreground font-medium">Click to add your first blouse design</p>
                        <p className="text-muted-foreground/60 text-sm mt-1">
                            Upload 1 or multiple photographs per design — front, back, embroidery, model &amp; more
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                        {items.map((item) => {
                            const isSelected = selectedItems.has(item.id);
                            const cover = item.coverImage || item.images[0];
                            return (
                                <div
                                    key={item.id}
                                    className={`group relative aspect-[3/4] rounded-xl overflow-hidden bg-muted border border-border ${
                                        selectMode ? "cursor-pointer" : ""
                                    } ${isSelected ? "ring-3 ring-maroon ring-offset-2" : ""}`}
                                    onClick={selectMode ? () => toggleItemSelection(item.id) : () => openEditModal(item)}
                                >
                                    {cover && (
                                        <img
                                            src={getImageUrl(cover.thumbnailUrl || cover.url)}
                                            alt={item.title || cover.originalName}
                                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                        />
                                    )}

                                    {/* Multi-image badge */}
                                    {item.imageCount > 1 && (
                                        <span className="absolute top-2 right-2 z-10 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                                            <Layers className="h-3 w-3" />
                                            {item.imageCount}
                                        </span>
                                    )}

                                    {selectMode ? (
                                        <div className="absolute top-2 left-2 z-10">
                                            <div
                                                className={`flex h-7 w-7 items-center justify-center rounded-md border-2 transition-all ${
                                                    isSelected
                                                        ? "bg-maroon border-maroon text-white"
                                                        : "bg-white/80 border-gray-300 text-transparent backdrop-blur-sm"
                                                }`}
                                            >
                                                <CheckCircle className="h-4 w-4" />
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="absolute inset-0 bg-midnight/0 group-hover:bg-midnight/50 transition-all flex items-center justify-center gap-2">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    openEditModal(item);
                                                }}
                                                className="opacity-0 group-hover:opacity-100 rounded-full bg-white/90 p-2.5 text-midnight transition hover:bg-white"
                                                title="Manage photos & cover"
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </button>
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDeleteItem(item);
                                                }}
                                                className="opacity-0 group-hover:opacity-100 rounded-full bg-red-500/90 p-2.5 text-white transition hover:bg-red-600"
                                                title="Delete design"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    )}

                                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-midnight/85 via-midnight/50 to-transparent px-3 py-2 text-white">
                                        <p className="text-xs font-medium truncate">
                                            {item.title || cover?.originalName || `Design #${item.id}`}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* ── Create Design Modal ───────────────────────────────── */}
                {showCreateDesign && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/70 p-4 overflow-y-auto">
                        <div className="w-full max-w-3xl rounded-2xl bg-card border border-border p-6 shadow-2xl my-8 max-h-[90vh] flex flex-col">
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h2 className="font-heading text-xl font-semibold text-foreground">Add Blouse Design</h2>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        Upload 1 or as many photographs as you like in any order. Select one as the cover image.
                                    </p>
                                </div>
                                <button
                                    onClick={resetCreateDesign}
                                    disabled={creatingDesign}
                                    className="text-muted-foreground hover:text-foreground"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            <form onSubmit={handleCreateDesignSubmit} className="flex flex-col flex-1 overflow-hidden">
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Design Title <span className="text-muted-foreground font-normal">(optional)</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={designTitle}
                                        onChange={(e) => setDesignTitle(e.target.value)}
                                        placeholder="e.g. Royal Zardosi Bridal Blouse"
                                        className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground focus:outline-none focus:border-maroon"
                                    />
                                </div>

                                <input
                                    ref={createFileInputRef}
                                    type="file"
                                    accept={IMAGE_ACCEPT}
                                    multiple
                                    className="hidden"
                                    onChange={(e) => {
                                        handleAddPendingFiles(e.target.files);
                                        e.target.value = "";
                                    }}
                                />

                                <div className="flex-1 overflow-y-auto pr-1">
                                    {pendingFiles.length === 0 ? (
                                        <div
                                            onClick={() => createFileInputRef.current?.click()}
                                            className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border p-12 cursor-pointer hover:border-maroon/50 transition"
                                        >
                                            <Upload className="h-10 w-10 text-muted-foreground/40 mb-3" />
                                            <p className="text-sm font-medium text-foreground">Click to select photographs</p>
                                            <p className="text-xs text-muted-foreground mt-1">
                                                Minimum 1 image, no maximum limit. Auto-converted to WebP.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                                            {pendingFiles.map((pf, idx) => {
                                                const isCover = idx === pendingPrimaryIdx;
                                                return (
                                                    <div
                                                        key={pf.tempId}
                                                        draggable
                                                        onDragStart={() => setCreateDragIdx(idx)}
                                                        onDragOver={(e) => e.preventDefault()}
                                                        onDrop={() => {
                                                            if (createDragIdx !== null) {
                                                                movePendingFile(createDragIdx, idx);
                                                                setCreateDragIdx(null);
                                                            }
                                                        }}
                                                        className={`group relative aspect-[3/4] rounded-xl overflow-hidden border bg-muted ${
                                                            isCover ? "border-maroon ring-2 ring-maroon" : "border-border"
                                                        }`}
                                                    >
                                                        <img
                                                            src={pf.previewUrl}
                                                            alt={pf.file.name}
                                                            className="h-full w-full object-cover"
                                                        />
                                                        <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
                                                            <span className="rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                                                {idx + 1}
                                                            </span>
                                                            <span className="rounded bg-black/50 p-0.5 text-white cursor-grab" title="Drag to reorder">
                                                                <GripVertical className="h-3 w-3" />
                                                            </span>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => removePendingFile(idx)}
                                                            className="absolute top-1.5 right-1.5 rounded-full bg-red-500/90 p-1 text-white hover:bg-red-600"
                                                            title="Remove"
                                                        >
                                                            <X className="h-3 w-3" />
                                                        </button>

                                                        <div className="absolute bottom-0 inset-x-0 bg-black/65 p-1.5 flex items-center justify-between gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => setPendingPrimaryIdx(idx)}
                                                                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium transition ${
                                                                    isCover
                                                                        ? "bg-maroon text-white"
                                                                        : "bg-white/15 text-white hover:bg-white/30"
                                                                }`}
                                                            >
                                                                <Star className={`h-3 w-3 ${isCover ? "fill-current" : ""}`} />
                                                                {isCover ? "Cover" : "Set Cover"}
                                                            </button>
                                                            <div className="flex items-center gap-0.5">
                                                                <button
                                                                    type="button"
                                                                    disabled={idx === 0}
                                                                    onClick={() => movePendingFile(idx, idx - 1)}
                                                                    className="rounded p-0.5 text-white hover:bg-white/20 disabled:opacity-30"
                                                                    title="Move earlier"
                                                                >
                                                                    <ChevronLeft className="h-3.5 w-3.5" />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    disabled={idx === pendingFiles.length - 1}
                                                                    onClick={() => movePendingFile(idx, idx + 1)}
                                                                    className="rounded p-0.5 text-white hover:bg-white/20 disabled:opacity-30"
                                                                    title="Move later"
                                                                >
                                                                    <ChevronRight className="h-3.5 w-3.5" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                            <button
                                                type="button"
                                                onClick={() => createFileInputRef.current?.click()}
                                                className="aspect-[3/4] rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center text-muted-foreground hover:border-maroon hover:text-maroon transition"
                                            >
                                                <Plus className="h-6 w-6 mb-1" />
                                                <span className="text-xs font-medium">Add More</span>
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div className="flex items-center justify-between gap-3 pt-4 mt-4 border-t border-border">
                                    <span className="text-xs text-muted-foreground">
                                        {pendingFiles.length} {pendingFiles.length === 1 ? "photograph" : "photographs"} selected
                                    </span>
                                    <div className="flex gap-3">
                                        <button
                                            type="button"
                                            onClick={resetCreateDesign}
                                            disabled={creatingDesign}
                                            className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-muted-foreground hover:border-maroon hover:text-maroon transition"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={creatingDesign || pendingFiles.length === 0}
                                            className="rounded-full bg-maroon px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60 flex items-center gap-2 transition"
                                        >
                                            {creatingDesign ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                                            {creatingDesign ? "Uploading..." : "Save Design"}
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* ── Edit Design Modal ─────────────────────────────────── */}
                {editingItem && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/70 p-4 overflow-y-auto">
                        <div className="w-full max-w-4xl rounded-2xl bg-card border border-border p-6 shadow-2xl my-8 max-h-[92vh] flex flex-col">
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h2 className="font-heading text-xl font-semibold text-foreground">Manage Design Photos</h2>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        Drag &amp; drop or use arrows to reorder, choose the cover image, add more photos, or replace/remove individual photos.
                                    </p>
                                </div>
                                <button
                                    onClick={closeEditModal}
                                    disabled={savingEdit || addingImages}
                                    className="text-muted-foreground hover:text-foreground"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            <div className="mb-4">
                                <label className="block text-sm font-medium text-foreground mb-1">
                                    Design Title <span className="text-muted-foreground font-normal">(optional)</span>
                                </label>
                                <input
                                    type="text"
                                    value={editTitle}
                                    onChange={(e) => setEditTitle(e.target.value)}
                                    placeholder="e.g. Royal Zardosi Bridal Blouse"
                                    className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground focus:outline-none focus:border-maroon"
                                />
                            </div>

                            <input
                                ref={addMoreInputRef}
                                type="file"
                                accept={IMAGE_ACCEPT}
                                multiple
                                className="hidden"
                                onChange={(e) => {
                                    handleAddMoreToItem(e.target.files);
                                    e.target.value = "";
                                }}
                            />
                            <input
                                ref={replaceInputRef}
                                type="file"
                                accept={IMAGE_ACCEPT}
                                className="hidden"
                                onChange={handleReplaceFileChange}
                            />

                            <div className="flex-1 overflow-y-auto pr-1">
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                                    {editImages.map((img, idx) => {
                                        const isCover = img.id === editPrimaryId;
                                        const isBusy = replacingPhotoId === img.id || deletingPhotoId === img.id;
                                        return (
                                            <div
                                                key={img.id}
                                                draggable={!isBusy}
                                                onDragStart={() => setEditDragIdx(idx)}
                                                onDragOver={(e) => e.preventDefault()}
                                                onDrop={() => {
                                                    if (editDragIdx !== null) {
                                                        setEditImages((prev) => reorderArray(prev, editDragIdx, idx));
                                                        setEditDragIdx(null);
                                                    }
                                                }}
                                                className={`group relative aspect-[3/4] rounded-xl overflow-hidden border bg-muted ${
                                                    isCover ? "border-maroon ring-2 ring-maroon" : "border-border"
                                                }`}
                                            >
                                                <img
                                                    src={getImageUrl(img.thumbnailUrl || img.url)}
                                                    alt={img.originalName}
                                                    className="h-full w-full object-cover"
                                                />

                                                {isBusy && (
                                                    <div className="absolute inset-0 z-20 flex items-center justify-center bg-midnight/60">
                                                        <Loader2 className="h-7 w-7 animate-spin text-white" />
                                                    </div>
                                                )}

                                                <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
                                                    <span className="rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                                        {idx + 1}
                                                    </span>
                                                    <span className="rounded bg-black/50 p-0.5 text-white cursor-grab" title="Drag to reorder">
                                                        <GripVertical className="h-3 w-3" />
                                                    </span>
                                                </div>

                                                <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => triggerReplaceImage(img.id)}
                                                        disabled={isBusy}
                                                        className="rounded-full bg-black/65 p-1.5 text-white hover:bg-black/85 transition"
                                                        title="Replace this photo"
                                                    >
                                                        <RefreshCw className="h-3 w-3" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteItemImage(img.id)}
                                                        disabled={isBusy || editImages.length <= 1}
                                                        className="rounded-full bg-red-500/90 p-1.5 text-white hover:bg-red-600 disabled:opacity-40 transition"
                                                        title={editImages.length <= 1 ? "At least 1 photo is required" : "Remove this photo"}
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                    </button>
                                                </div>

                                                <div className="absolute bottom-0 inset-x-0 bg-black/70 p-1.5 flex items-center justify-between gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => setEditPrimaryId(img.id)}
                                                        className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium transition ${
                                                            isCover
                                                                ? "bg-maroon text-white"
                                                                : "bg-white/15 text-white hover:bg-white/30"
                                                        }`}
                                                    >
                                                        <Star className={`h-3 w-3 ${isCover ? "fill-current" : ""}`} />
                                                        {isCover ? "Cover" : "Set Cover"}
                                                    </button>
                                                    <div className="flex items-center gap-0.5">
                                                        <button
                                                            type="button"
                                                            disabled={idx === 0}
                                                            onClick={() => setEditImages((prev) => reorderArray(prev, idx, idx - 1))}
                                                            className="rounded p-0.5 text-white hover:bg-white/20 disabled:opacity-30"
                                                            title="Move earlier"
                                                        >
                                                            <ChevronLeft className="h-3.5 w-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={idx === editImages.length - 1}
                                                            onClick={() => setEditImages((prev) => reorderArray(prev, idx, idx + 1))}
                                                            className="rounded p-0.5 text-white hover:bg-white/20 disabled:opacity-30"
                                                            title="Move later"
                                                        >
                                                            <ChevronRight className="h-3.5 w-3.5" />
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}

                                    <button
                                        type="button"
                                        disabled={addingImages}
                                        onClick={() => addMoreInputRef.current?.click()}
                                        className="aspect-[3/4] rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center text-muted-foreground hover:border-maroon hover:text-maroon transition disabled:opacity-50"
                                    >
                                        {addingImages ? (
                                            <Loader2 className="h-6 w-6 animate-spin mb-1" />
                                        ) : (
                                            <Plus className="h-6 w-6 mb-1" />
                                        )}
                                        <span className="text-xs font-medium">
                                            {addingImages ? "Uploading..." : "Add More Photos"}
                                        </span>
                                    </button>
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-3 pt-4 mt-4 border-t border-border">
                                <span className="text-xs text-muted-foreground">
                                    {editImages.length} {editImages.length === 1 ? "photograph" : "photographs"} in this design
                                </span>
                                <div className="flex gap-3">
                                    <button
                                        type="button"
                                        onClick={closeEditModal}
                                        disabled={savingEdit}
                                        className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-muted-foreground hover:border-maroon hover:text-maroon transition"
                                    >
                                        Close
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleSaveEdit}
                                        disabled={savingEdit || addingImages}
                                        className="rounded-full bg-maroon px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60 flex items-center gap-2 transition"
                                    >
                                        {savingEdit ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                                        {savingEdit ? "Saving..." : "Save Changes"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </main>
    );
};

export default AdminGallery;
