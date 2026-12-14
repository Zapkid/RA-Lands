"use client";

import { useState } from "react";
import Image from "next/image";
import { clsx } from "clsx";
import { LandscapeArt } from "@/components/LandscapeArt";

/** Main photo plus a thumbnail strip; clicking a thumbnail shows it enlarged in the main spot. */
export function PhotoGallery({ photos, name }: { photos: string[]; name: string }) {
  const [active, setActive] = useState(0);

  return (
    <div>
      <div className="relative aspect-video overflow-hidden rounded-xl bg-sand-soft">
        {photos.length > 0 ? (
          <Image
            key={photos[active]}
            src={photos[active]}
            alt={`${name}: photo ${active + 1} of ${photos.length}`}
            fill
            priority={active === 0}
            sizes="(min-width: 1024px) 700px, 100vw"
            className="object-cover"
          />
        ) : (
          <LandscapeArt variant={0} className="h-full w-full" />
        )}
      </div>
      {photos.length > 1 ? (
        <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {photos.map((src, i) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Show photo ${i + 1} of ${photos.length}`}
                aria-current={i === active}
                className={clsx(
                  "relative block aspect-video w-full overflow-hidden rounded-lg bg-sand-soft ring-2 ring-offset-2 transition",
                  i === active ? "ring-gold-dark" : "ring-transparent opacity-80 hover:opacity-100",
                )}
              >
                <Image src={src} alt="" fill sizes="(min-width: 640px) 170px, 33vw" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
