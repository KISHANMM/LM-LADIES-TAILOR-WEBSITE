import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { apiFetch, API_BASE } from "@/lib/api";

interface AlbumSummary {
  id: number;
  name: string;
  description: string | null;
  photoCount: number;
  coverPhoto: string | null;
}

interface PhotoItem {
  id: number;
  albumId: number;
  fileName: string;
  originalName: string;
  url: string;
  createdAt: string;
}

const getPlaceholderColor = (id: number) => {
  const colors = [
    "from-maroon to-maroon-dark",
    "from-gold to-gold-deep",
    "from-maroon-dark to-midnight",
    "from-gold-deep to-maroon",
    "from-maroon to-gold",
    "from-midnight to-maroon-dark",
  ];
  return colors[id % colors.length];
};

// Rewrite backend-absolute URLs to use the configured API_BASE.
// Handles both relative paths (e.g. "uploads/1/foo.webp") and full URLs
// (e.g. "https://localhost:7298/uploads/1/foo.webp") from the backend.
const getImageUrl = (urlOrPath: string): string => {
  if (!urlOrPath) return "";
  try {
    // If it's a full URL, extract just the pathname
    const parsed = new URL(urlOrPath);
    return `${API_BASE}${parsed.pathname}`;
  } catch {
    // It's already a relative path
    return `${API_BASE}/${urlOrPath.replace(/^\//, "")}`;
  }
};

const Gallery = () => {
  const [searchParams] = useSearchParams();
  const [albums, setAlbums] = useState<AlbumSummary[]>([]);
  const [activeAlbum, setActiveAlbum] = useState<number | null>(null);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [selectedPhoto, setSelectedPhoto] = useState<PhotoItem | null>(null);
  const [loadingAlbums, setLoadingAlbums] = useState(true);
  const [loadingPhotos, setLoadingPhotos] = useState(false);

  // Fetch all albums on mount
  useEffect(() => {
    apiFetch<AlbumSummary[]>("/api/albums")
      .then((data) => {
        setAlbums(data);
        // Auto-select album from ?album= query param (e.g. ?album=bridal)
        const albumParam = searchParams.get("album");
        if (albumParam) {
          const match = data.find((a) =>
            a.name.toLowerCase().includes(albumParam.toLowerCase())
          );
          if (match) setActiveAlbum(match.id);
        }
      })
      .catch(console.error)
      .finally(() => setLoadingAlbums(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch photos when an album is selected
  useEffect(() => {
    if (activeAlbum === null) {
      setPhotos([]);
      return;
    }
    setLoadingPhotos(true);
    apiFetch<PhotoItem[]>(`/api/albums/${activeAlbum}/photos`)
      .then(setPhotos)
      .catch(console.error)
      .finally(() => setLoadingPhotos(false));
  }, [activeAlbum]);

  return (
    <main>
      {/* Hero */}
      <section className="bg-gradient-hero pt-32 pb-20">
        <div className="container mx-auto px-4 text-center">
          <p className="font-accent text-2xl text-secondary mb-2">Our Work</p>
          <h1 className="font-heading text-4xl md:text-6xl font-bold text-primary-foreground mb-4">
            Gallery
          </h1>
          <p className="text-primary-foreground/70 max-w-lg mx-auto">
            A showcase of our finest creations — every stitch tells a story of craftsmanship
          </p>
        </div>
      </section>

      {/* Gallery */}
      <section className="py-24 bg-background">
        <div className="container mx-auto px-4">

          {loadingAlbums ? (
            <div className="flex justify-center py-20">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-maroon border-t-transparent" />
            </div>
          ) : albums.length === 0 ? (
            <p className="text-center text-muted-foreground py-12">
              No albums yet — check back soon!
            </p>
          ) : (
            <>
              {/* Album Filter Tabs */}
              <div className="flex flex-wrap justify-center gap-3 mb-12">
                <button
                  onClick={() => setActiveAlbum(null)}
                  className={`rounded-full px-6 py-2 text-sm font-semibold transition-all ${activeAlbum === null
                    ? "bg-maroon text-primary-foreground shadow-maroon"
                    : "border border-border text-muted-foreground hover:border-maroon hover:text-maroon"
                    }`}
                >
                  All Albums
                </button>
                {albums.map((album) => (
                  <button
                    key={album.id}
                    onClick={() => setActiveAlbum(album.id)}
                    className={`rounded-full px-6 py-2 text-sm font-semibold transition-all ${activeAlbum === album.id
                      ? "bg-maroon text-primary-foreground shadow-maroon"
                      : "border border-border text-muted-foreground hover:border-maroon hover:text-maroon"
                      }`}
                  >
                    {album.name}
                    <span className="ml-1.5 text-xs opacity-70">({album.photoCount})</span>
                  </button>
                ))}
              </div>

              {/* Album Cards (when no specific album is selected) */}
              {activeAlbum === null && (
                <motion.div layout className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {albums.map((album) => (
                    <motion.div
                      key={album.id}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.3 }}
                      onClick={() => setActiveAlbum(album.id)}
                      className="group relative aspect-[3/4] rounded-2xl overflow-hidden cursor-pointer"
                    >
                      {album.coverPhoto ? (
                        <img
                          src={getImageUrl(album.coverPhoto)}
                          alt={album.name}
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div
                          className={`absolute inset-0 bg-gradient-to-br ${getPlaceholderColor(album.id)} opacity-80`}
                        />
                      )}
                      <div className="absolute inset-0 bg-midnight/0 group-hover:bg-midnight/50 transition-all duration-300 flex items-end">
                        <div className="w-full p-6 translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                          <h3 className="font-heading text-xl font-semibold text-primary-foreground mt-1">
                            {album.name}
                          </h3>
                          {album.description && (
                            <p className="text-sm text-primary-foreground/70 mt-1">{album.description}</p>
                          )}
                          <p className="text-xs text-secondary mt-1">{album.photoCount} photos</p>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              )}

              {/* Photos in selected album */}
              {activeAlbum !== null && (
                <>
                  {loadingPhotos ? (
                    <div className="flex justify-center py-20">
                      <div className="h-10 w-10 animate-spin rounded-full border-4 border-maroon border-t-transparent" />
                    </div>
                  ) : photos.length === 0 ? (
                    <p className="text-center text-muted-foreground py-12">
                      No photos in this album yet.
                    </p>
                  ) : (
                    <motion.div layout className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      <AnimatePresence mode="popLayout">
                        {photos.map((photo) => (
                          <motion.div
                            key={photo.id}
                            layout
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            transition={{ duration: 0.3 }}
                            onClick={() => setSelectedPhoto(photo)}
                            className="group relative aspect-[3/4] rounded-2xl overflow-hidden cursor-pointer"
                          >
                            <img
                              src={getImageUrl(photo.url)}
                              alt={photo.originalName}
                              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-midnight/0 group-hover:bg-midnight/40 transition-all duration-300" />
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </motion.div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </section>

      {/* Lightbox with navigation */}
      <AnimatePresence>
        {selectedPhoto && (() => {
          const currentIndex = photos.findIndex((p) => p.id === selectedPhoto.id);
          const hasPrev = currentIndex > 0;
          const hasNext = currentIndex < photos.length - 1;

          const goPrev = (e?: React.MouseEvent) => {
            e?.stopPropagation();
            if (hasPrev) setSelectedPhoto(photos[currentIndex - 1]);
          };
          const goNext = (e?: React.MouseEvent) => {
            e?.stopPropagation();
            if (hasNext) setSelectedPhoto(photos[currentIndex + 1]);
          };

          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/90 p-4"
              onClick={() => setSelectedPhoto(null)}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft") goPrev();
                else if (e.key === "ArrowRight") goNext();
                else if (e.key === "Escape") setSelectedPhoto(null);
              }}
              tabIndex={0}
              ref={(el) => el?.focus()}
            >
              {/* Previous arrow */}
              {hasPrev && (
                <button
                  onClick={goPrev}
                  className="absolute left-4 md:left-8 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm hover:bg-white/25 transition-all"
                  aria-label="Previous photo"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
              )}

              {/* Photo */}
              <motion.img
                key={selectedPhoto.id}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                transition={{ duration: 0.2 }}
                src={getImageUrl(selectedPhoto.url)}
                alt={selectedPhoto.originalName}
                className="max-h-[90vh] max-w-[85vw] rounded-2xl object-contain shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              />

              {/* Next arrow */}
              {hasNext && (
                <button
                  onClick={goNext}
                  className="absolute right-4 md:right-8 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm hover:bg-white/25 transition-all"
                  aria-label="Next photo"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              )}

              {/* Close button */}
              <button
                className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 transition-colors"
                onClick={() => setSelectedPhoto(null)}
              >
                ✕
              </button>

              {/* Photo counter */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-4 py-1.5 text-sm text-white backdrop-blur-sm">
                {currentIndex + 1} / {photos.length}
              </div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </main>
  );
};

export default Gallery;
