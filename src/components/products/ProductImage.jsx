import React from "react";

/** Imagen de producto con placeholder dulce (emoji + color de categoría) si no hay foto. */
export default function ProductImage({ src, alt, category, className = "", imgClassName = "" }) {
  if (src) {
    return (
      <img src={src} alt={alt} loading="lazy" className={`w-full h-full object-cover ${imgClassName}`} />
    );
  }
  const color = category?.color || "#f43f7a";
  return (
    <div
      className={`w-full h-full flex items-center justify-center sprinkles ${className}`}
      style={{ backgroundColor: `${color}22` }}
      role="img"
      aria-label={alt}
    >
      <span className="text-6xl md:text-7xl drop-shadow-sm">{category?.emoji || "🍬"}</span>
    </div>
  );
}
