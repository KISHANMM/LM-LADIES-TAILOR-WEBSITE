import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Layers, ChevronLeft, ChevronRight, X } from "lucide-react";
import { apiFetch, getImageUrl } from "@/lib/api";

interface AlbumSummary {
  id: number;
  name: string;
  description: string | null;
  photoCount: number;
  itemCount?: number;
  coverPhoto: string | null;
}

interface PhotoItem {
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
  coverImage: PhotoItem | null;
  images: PhotoItem[];
  imageCount: number;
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

/** Order a design's images so the primary/cover image is always displayed first. */
function getOrderedSlides(item: GalleryItem): PhotoItem[] {
  if (!item.images || item.images.length === 0) return [];
  const primaryId = item.primaryImageId ?? item.coverImage?.id;
  if (!primaryId) return item.images;
  const primary = item.images.find((img) => img.id === primaryId);
  if (!primary) return item.images;
  return [primary, ...item.images.filter((img) => img.id !== primaryId)];
}

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 60 : direction < 0 ? -60 : 0,
    opacity: 0,
    scale: 0.96,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -60 : direction < 0 ? 60 : 0,
    opacity: 0,
    scale: 0.96,
  }),
};

const Gallery = () => {
  const [searchParams] = useSearchParams();
  const [albums, setAlbums] = useState<AlbumSummary[]>([]);
  const [activeAlbum, setActiveAlbum] = useState<number | null>(null);
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState(0);
  const [loadingAlbums, setLoadingAlbums] = useState(true);
  const [loadingItems, setLoadingItems] = useState(false);

  // Fetch all albums on mount
  useEffect(() => {
    apiFetch<AlbumSummary[]>("/api/albums")
      .then((data) => {
        setAlbums(data);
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

  // Fetch gallery items when an album is selected
  useEffect(() => {
    if (activeAlbum === null) {
      setItems([]);
      return;
    }
    setLoadingItems(true);
    apiFetch<GalleryItem[]>(`/api/albums/${activeAlbum}/items`)
      .then(setItems)
      .catch(console.error)
      .finally(() => setLoadingItems(false));
  }, [activeAlbum]);

  const openLightbox = (item: GalleryItem) => {
    setSelectedItem(item);
    setSlideIndex(0);
    setSlideDirection(0);
  };

  const closeLightbox = useCallback(() => {
    setSelectedItem(null);
    setSlideIndex(0);
    setSlideDirection(0);
  }, []);

  const slides = selectedItem ? getOrderedSlides(selectedItem) : [];
  const hasMultiple = slides.length > 1;
  const hasPrev = slideIndex > 0;
  const hasNext = slideIndex < slides.length - 1;

  const goPrev = useCallback(() => {
    if (slideIndex > 0) {
      setSlideDirection(-1);
      setSlideIndex((prev) => prev - 1);
    }
  }, [slideIndex]);

  const goNext = useCallback(() => {
    if (slideIndex < slides.length - 1) {
      setSlideDirection(1);
      setSlideIndex((prev) => prev + 1);
    }
  }, [slideIndex, slides.length]);

  const goToSlide = (targetIdx: number) => {
    if (targetIdx === slideIndex) return;
    setSlideDirection(targetIdx > slideIndex ? 1 : -1);
    setSlideIndex(targetIdx);
  };

  return (
    <main className="overflow-x-clip">
      {/* Hero */}
      <section className="bg-gradient-hero pt-28 pb-16 sm:pt-32 sm:pb-20">
        <div className="container mx-auto px-4 text-center">
          <p className="font-accent text-2xl text-secondary mb-2">Our Work</p>
          <h1 className="font-heading text-3xl sm:text-4xl md:text-6xl font-bold text-primary-foreground mb-4 leading-tight">
            Gallery
          </h1>
          <p className="text-primary-foreground/70 max-w-lg mx-auto text-sm sm:text-base">
            A showcase of our finest creations — every stitch tells a story of craftsmanship
          </p>
        </div>
      </section>

      {/* Gallery */}
      <section className="py-12 sm:py-16 md:py-24 bg-background">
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
              <div className="flex flex-wrap justify-center gap-2 sm:gap-3 mb-8 sm:mb-12">
                <button
                  onClick={() => setActiveAlbum(null)}
                  className={`rounded-full px-4 sm:px-6 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold transition-all max-w-full ${
                    activeAlbum === null
                      ? "bg-maroon text-primary-foreground shadow-maroon"
                      : "border border-border text-muted-foreground hover:border-maroon hover:text-maroon"
                  }`}
                >
                  All Albums
                </button>
                {albums.map((album) => {
                  const count = album.itemCount ?? album.photoCount;
                  return (
                    <button
                      key={album.id}
                      onClick={() => setActiveAlbum(album.id)}
                      className={`rounded-full px-4 sm:px-6 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold transition-all max-w-full ${
                        activeAlbum === album.id
                          ? "bg-maroon text-primary-foreground shadow-maroon"
                          : "border border-border text-muted-foreground hover:border-maroon hover:text-maroon"
                      }`}
                    >
                      {album.name}
                      <span className="ml-1.5 text-xs opacity-70">({count})</span>
                    </button>
                  );
                })}
              </div>

              {/* Album Cards */}
              {activeAlbum === null && (
                <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  {albums.map((album) => {
                    const count = album.itemCount ?? album.photoCount;
                    return (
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
                        <div className="absolute inset-0 bg-gradient-to-t from-midnight/80 via-midnight/20 to-transparent md:bg-none md:bg-midnight/0 md:group-hover:bg-midnight/50 transition-all duration-300 flex items-end">
                          <div className="w-full p-4 sm:p-6 translate-y-0 md:translate-y-full md:group-hover:translate-y-0 transition-transform duration-300">
                            <h3 className="font-heading text-xl font-semibold text-primary-foreground mt-1 break-words">
                              {album.name}
                            </h3>
                            {album.description && (
                              <p className="text-sm text-primary-foreground/70 mt-1 line-clamp-2">
                                {album.description}
                              </p>
                            )}
                            <p className="text-xs text-secondary mt-1">
                              {count} {count === 1 ? "design" : "designs"}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </motion.div>
              )}

              {/* Designs in selected album */}
              {activeAlbum !== null && (
                <>
                  {loadingItems ? (
                    <div className="flex justify-center py-20">
                      <div className="h-10 w-10 animate-spin rounded-full border-4 border-maroon border-t-transparent" />
                    </div>
                  ) : items.length === 0 ? (
                    <p className="text-center text-muted-foreground py-12">
                      No designs in this album yet.
                    </p>
                  ) : (
                    <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                      <AnimatePresence mode="popLayout">
                        {items.map((item) => {
                          const cover = item.coverImage || item.images[0];
                          if (!cover) return null;
                          return (
                            <motion.div
                              key={item.id}
                              layout
                              initial={{ opacity: 0, scale: 0.9 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.9 }}
                              transition={{ duration: 0.3 }}
                              onClick={() => openLightbox(item)}
                              className="group relative aspect-[3/4] rounded-2xl overflow-hidden cursor-pointer bg-muted"
                            >
                              <img
                                src={getImageUrl(cover.thumbnailUrl || cover.url)}
                                alt={item.title || cover.originalName}
                                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                              <div className="absolute inset-0 bg-midnight/0 group-hover:bg-midnight/35 transition-all duration-300" />

                              {item.imageCount > 1 && (
                                <span className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-midnight/70 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                                  <Layers className="h-3.5 w-3.5 text-secondary" />
                                  1 / {item.imageCount}
                                </span>
                              )}

                              {item.title && (
                                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-midnight/80 via-midnight/30 to-transparent p-4 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-300">
                                  <p className="font-heading text-base font-semibold text-white truncate">
                                    {item.title}
                                  </p>
                                </div>
                              )}
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </motion.div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </section>

      {/* Premium Multi-Image Lightbox */}
      <AnimatePresence>
        {selectedItem && slides.length > 0 && (() => {
          const currentSlide = slides[slideIndex] || slides[0];
          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-midnight/95 p-3 sm:p-6 select-none"
              onClick={closeLightbox}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft" && hasMultiple) goPrev();
                else if (e.key === "ArrowRight" && hasMultiple) goNext();
                else if (e.key === "Escape") closeLightbox();
              }}
              tabIndex={0}
              ref={(el) => el?.focus()}
            >
              {/* Top bar: title & close */}
              <div
                className="w-full max-w-5xl flex items-center justify-between mb-2 sm:mb-4 px-1"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="min-w-0 pr-4">
                  {selectedItem.title && (
                    <h2 className="font-heading text-base sm:text-xl font-semibold text-white truncate">
                      {selectedItem.title}
                    </h2>
                  )}
                </div>
                <button
                  aria-label="Close lightbox"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                  onClick={closeLightbox}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Main image stage */}
              <div
                className="relative flex-1 w-full max-w-5xl flex items-center justify-center min-h-0"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Previous arrow (only when multiple images exist & not on first) */}
                {hasMultiple && hasPrev && (
                  <button
                    onClick={goPrev}
                    className="absolute left-1 sm:left-3 z-20 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm hover:bg-white/25 transition-all"
                    aria-label="Previous photograph"
                  >
                    <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
                  </button>
                )}

                <AnimatePresence mode="wait" custom={slideDirection}>
                  <motion.img
                    key={currentSlide.id}
                    custom={slideDirection}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    drag={hasMultiple ? "x" : false}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.25}
                    onDragEnd={(_, info) => {
                      if (!hasMultiple) return;
                      if (info.offset.x < -50 && hasNext) {
                        goNext();
                      } else if (info.offset.x > 50 && hasPrev) {
                        goPrev();
                      }
                    }}
                    src={getImageUrl(currentSlide.url)}
                    alt={selectedItem.title || currentSlide.originalName}
                    className="max-h-[75vh] sm:max-h-[80vh] max-w-[92vw] sm:max-w-[82vw] rounded-2xl object-contain shadow-2xl touch-pan-y cursor-grab active:cursor-grabbing"
                    draggable={false}
                  />
                </AnimatePresence>

                {/* Next arrow (only when multiple images exist & not on last) */}
                {hasMultiple && hasNext && (
                  <button
                    onClick={goNext}
                    className="absolute right-1 sm:right-3 z-20 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm hover:bg-white/25 transition-all"
                    aria-label="Next photograph"
                  >
                    <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
                  </button>
                )}
              </div>

              {/* Bottom controls: pagination dots + counter (only when multiple images exist) */}
              {hasMultiple && (
                <div
                  className="mt-3 sm:mt-4 flex flex-col items-center gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-1.5">
                    {slides.map((s, idx) => (
                      <button
                        key={s.id}
                        onClick={() => goToSlide(idx)}
                        aria-label={`View photograph ${idx + 1}`}
                        className={`h-2 rounded-full transition-all duration-200 ${
                          idx === slideIndex
                            ? "w-6 bg-secondary"
                            : "w-2 bg-white/35 hover:bg-white/60"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="rounded-full bg-black/50 px-4 py-1 text-xs sm:text-sm text-white/90 backdrop-blur-sm">
                    {slideIndex + 1} / {slides.length}
                  </div>
                </div>
              )}
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </main>
  );
};

export default Gallery;
