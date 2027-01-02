"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/counter.css";
import "yet-another-react-lightbox/plugins/thumbnails.css";
import Lightbox from "yet-another-react-lightbox";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import Counter from "yet-another-react-lightbox/plugins/counter";
import Thumbnails from "yet-another-react-lightbox/plugins/thumbnails";

interface GalleryImage {
  id: string;
  url: string;
}

interface Props {
  images: readonly GalleryImage[];
  alt: string;
}

export function ProductImageGallery({ images, alt }: Props) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div className="flex aspect-square w-full items-center justify-center rounded-t-2xl bg-muted text-xs text-muted-foreground">
        <ImageOff className="mr-1 size-4" />
        Sin imagen
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setIndex(0);
          setOpen(true);
        }}
        aria-label={`Ver ${images.length} imagenes de ${alt}`}
        className="group relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-t-2xl"
      >
        <Image
          src={images[0].url}
          alt={alt}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute right-1.5 bottom-1.5 rounded-full bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
          {images.length} foto{images.length !== 1 ? "s" : ""}
        </span>
      </button>
      <Lightbox
        open={open}
        close={() => setOpen(false)}
        index={index}
        slides={images.map(({ url }) => ({ src: url, alt }))}
        plugins={[Zoom, Thumbnails, Counter]}
        on={{
          view: ({ index: current }) => setIndex(current),
          exited: () => setIndex(0),
        }}
        zoom={{ maxZoomPixelRatio: 2, scrollToZoom: true }}
        counter={{ container: { style: { fontSize: "20px" } } }}
        controller={{ closeOnBackdropClick: true }}
        carousel={{ imageFit: "contain", padding: "1px" }}
        animation={{ fade: 200, swipe: 300 }}
        labels={{
          Close: "Cerrar",
          Next: "Siguiente",
          Previous: "Anterior",
        }}
      />
    </>
  );
}
