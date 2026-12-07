"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";

import { MOSAIC_PHOTOS } from "@/lib/generated/mosaicPhotos.generated";
import {
  MOSAIC_GAP_PX,
  getMosaicColumnCount,
  type MosaicProfile,
} from "@/lib/mosaic";

const EXPANDED_PHOTO_TRANSITION = {
  type: "spring",
  stiffness: 220,
  damping: 30,
  mass: 0.85,
} as const;

const PROFILE_IDLE_SCALE: Record<MosaicProfile, number> = {
  ultraWide: 1.1,
  wide: 1.08,
  landscape: 1.07,
  square: 1.05,
  portrait: 1.1,
  tallPortrait: 1.13,
};

const PROFILE_ACTIVE_SCALE: Record<MosaicProfile, number> = {
  ultraWide: 1.01,
  wide: 1.01,
  landscape: 1.01,
  square: 1,
  portrait: 1.02,
  tallPortrait: 1.03,
};

function getThumbnailScale(profile: MosaicProfile, isActive: boolean) {
  return isActive ? PROFILE_ACTIVE_SCALE[profile] : PROFILE_IDLE_SCALE[profile];
}

export function PhotoMosaic() {
  const [activePhotoSrc, setActivePhotoSrc] = useState<string | null>(null);
  const [gridWidth, setGridWidth] = useState(0);
  const reduceMotion = useReducedMotion();
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = gridRef.current;

    if (!element) {
      return;
    }

    const updateGridWidth = () => {
      setGridWidth(element.clientWidth);
    };

    updateGridWidth();

    if (typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver(updateGridWidth);
    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, []);

  const columns = getMosaicColumnCount(gridWidth || 1024);
  const cellSize =
    gridWidth > 0
      ? (gridWidth - MOSAIC_GAP_PX * (columns - 1)) / columns
      : 96;
  const activePhoto = MOSAIC_PHOTOS.find((photo) => photo.src === activePhotoSrc);

  return (
    <div className="mt-16 sm:mt-20">
      <LayoutGroup>
        <div
          ref={gridRef}
          className="relative"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setActivePhotoSrc(null);
            }
          }}
        >
          <div
            className="grid gap-2"
            style={{
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              gridAutoRows: `${cellSize}px`,
            }}
          >
            {MOSAIC_PHOTOS.map((photo, index) => {
              const isActive = activePhotoSrc === photo.src;
              const isDimmed = activePhotoSrc !== null && activePhotoSrc !== photo.src;
              const layoutId = `mosaic-photo-${index}`;

              return (
                <motion.button
                  key={photo.src}
                  type="button"
                  className="group relative cursor-zoom-in overflow-hidden rounded-lg border bg-[var(--surface-soft)] text-left backdrop-blur-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--page-bg)]"
                  style={{
                    zIndex: isActive ? 1 : 0,
                    borderColor: isActive
                      ? "var(--primary)"
                      : "var(--photo-frame-border)",
                    boxShadow: isActive
                      ? "0 28px 80px var(--shadow-warm)"
                      : "0 14px 36px var(--shadow-soft)",
                  }}
                  animate={{ opacity: isDimmed ? 0.4 : 1 }}
                  transition={{
                    opacity: { duration: reduceMotion ? 0 : 0.2 },
                  }}
                  onBlur={(event) => {
                    if (!gridRef.current?.contains(event.relatedTarget as Node | null)) {
                      setActivePhotoSrc(null);
                    }
                  }}
                  onClick={() => {
                    if (isActive) {
                      setActivePhotoSrc(null);
                      return;
                    }

                    setActivePhotoSrc(photo.src);
                  }}
                  aria-label={`${isActive ? "Collapse" : "Expand"} photo: ${photo.alt}`}
                  aria-expanded={isActive}
                >
                  <motion.div
                    layoutId={layoutId}
                    className="absolute inset-0"
                    animate={{
                      scale: getThumbnailScale(photo.profile, isActive),
                    }}
                    transition={reduceMotion ? { duration: 0 } : EXPANDED_PHOTO_TRANSITION}
                  >
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      fill
                      sizes="(max-width: 639px) calc((100vw - 48px) / 2), (max-width: 1023px) calc((100vw - 64px) / 3), 340px"
                      className="object-cover"
                      style={{ objectPosition: photo.objectPosition }}
                    />
                  </motion.div>

                  <motion.div
                    aria-hidden
                    className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,141,135,0.18),rgba(255,255,255,0),rgba(36,2,10,0.24))]"
                    animate={{ opacity: isActive ? 0.12 : 0.82 }}
                    transition={{ duration: reduceMotion ? 0 : 0.18 }}
                  />
                  <motion.div
                    aria-hidden
                    className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(255,215,9,0.22),transparent_48%)]"
                    animate={{ opacity: isActive ? 0.36 : 0 }}
                    transition={{ duration: reduceMotion ? 0 : 0.24 }}
                  />
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence>
            {activePhoto ? (
              <motion.div
                className="fixed inset-0 z-50 flex cursor-zoom-out items-center justify-center bg-[rgba(36,2,10,0.42)] px-4 py-8 backdrop-blur-sm sm:px-8"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.18 }}
                onClick={() => setActivePhotoSrc(null)}
                role="dialog"
                aria-modal="true"
                aria-label={activePhoto.alt}
              >
                <motion.div
                  layoutId={`mosaic-photo-${MOSAIC_PHOTOS.indexOf(activePhoto)}`}
                  className="relative w-full overflow-hidden rounded-lg border border-[var(--photo-frame-border)] bg-[var(--surface-soft)] shadow-[0_32px_90px_var(--shadow-soft)]"
                  style={{
                    aspectRatio: activePhoto.aspectRatio,
                    width: `min(92vw, 1080px, calc(78vh * ${activePhoto.aspectRatio}))`,
                  }}
                  transition={reduceMotion ? { duration: 0 } : EXPANDED_PHOTO_TRANSITION}
                >
                  <Image
                    src={activePhoto.fullSrc}
                    alt={activePhoto.alt}
                    fill
                    sizes="(max-width: 767px) 92vw, 1080px"
                    className="object-contain"
                    style={{ objectPosition: activePhoto.objectPosition }}
                  />
                </motion.div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </LayoutGroup>
    </div>
  );
}
