"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import Tag from "@/components/ui/Tag";
import { coverColorFor, formatPrice } from "@/lib/format";

export default function BookCover({ book, index = 0, interactive = true }) {
  const shouldReduceMotion = useReducedMotion();
  const coverColor = coverColorFor(book.title);
  const ratingText = `${Number(book.rating ?? 0).toFixed(1)} / 5`;

  const content = (
    <>
      {/* 2:3 book cover */}
      <div
        className={`relative aspect-[2/3] w-full overflow-hidden rounded-[3px] border border-black/40 ${coverColor} ${
          interactive
            ? "transition-transform duration-200 group-hover:-translate-y-1 group-focus-visible:ring-2 group-focus-visible:ring-brass"
            : ""
        }`}
      >
        {/* Darker 6px spine strip on the left with a faint highlight line */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-[6px] border-r border-white/10 bg-black/35" />

        {/* Subtle grain overlay */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />

        {/* 1px inset brass-dim hairline frame */}
        <div className="relative flex h-full flex-col justify-between p-5 pl-6">
          <div
            className={`pointer-events-none absolute inset-2.5 left-3.5 rounded-[2px] border border-brass-dim/55 ${
              interactive ? "transition-colors duration-200 group-hover:border-brass" : ""
            }`}
          />

          {/* Top: genre label + title */}
          <div className="relative z-10 space-y-2 p-1.5">
            {book.genre && (
              <p className="truncate font-mono text-[9px] uppercase tracking-widest text-text/75">
                {book.genre}
              </p>
            )}
            <h2 className="line-clamp-4 font-serif text-base leading-snug text-text sm:text-lg">
              {book.title}
            </h2>
          </div>

          {/* Bottom: author */}
          <p className="relative z-10 truncate p-1.5 font-mono text-[10px] uppercase tracking-wider text-text/75">
            {book.author}
          </p>
        </div>
      </div>

      {/* Metadata below the cover (resting above the shelf ledge) */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="font-mono text-xs text-text">
          {formatPrice(book.price)}
        </span>
        <span className="font-mono text-[11px] text-muted">{ratingText}</span>
      </div>

      {book.inStock === false && (
        <div className="mt-2">
          <Tag className="border-danger/50 text-danger">Out of stock</Tag>
        </div>
      )}
    </>
  );

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: shouldReduceMotion ? 0 : 0.25,
        delay: shouldReduceMotion ? 0 : Math.min(index * 0.04, 0.32),
      }}
      className="flex flex-col border-b border-line px-4 pt-2 pb-4"
    >
      {interactive ? (
        <Link href={`/books/${book._id}`} className="group block focus-visible:outline-none">
          {content}
        </Link>
      ) : (
        <div>{content}</div>
      )}
    </motion.div>
  );
}
