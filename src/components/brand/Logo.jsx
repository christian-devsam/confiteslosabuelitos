import React from "react";
import { SITE } from "@/lib/siteConfig";

/** Caramelo envuelto (SVG propio de la marca). */
export function CandyMark({ className = "w-10 h-10" }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M8 22 L18 32 L8 42 Z" fill="#f43f7a" stroke="#3b2216" strokeWidth="3" strokeLinejoin="round" />
      <path d="M56 22 L46 32 L56 42 Z" fill="#f43f7a" stroke="#3b2216" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="32" cy="32" r="15" fill="#ffd23f" stroke="#3b2216" strokeWidth="3" />
      <path d="M22 26 Q32 34 42 26 M21 34 Q32 42 43 34" fill="none" stroke="#f43f7a" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo({ light = false, size = "md" }) {
  const big = size === "lg";
  return (
    <span className="flex items-center gap-2 select-none">
      <CandyMark className={`${big ? "w-12 h-12" : "w-10 h-10"} animate-wobble`} />
      <span className="flex flex-col leading-none">
        <span className={`font-heading uppercase tracking-[0.2em] ${big ? "text-[11px]" : "text-[10px]"} ${light ? "text-white/70" : "text-muted-foreground"}`}>
          Confitería
        </span>
        <span className={`font-script ${big ? "text-3xl" : "text-2xl"} ${light ? "text-secondary" : "text-primary"} -mt-0.5`}>
          {SITE.name}
        </span>
      </span>
    </span>
  );
}
