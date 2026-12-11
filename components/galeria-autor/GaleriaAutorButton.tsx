"use client";

import Link from "next/link";

export function GaleriaAutorButton() {
  return (
    <Link
      href="/galeria-de-autor"
      aria-label="Visitar Galería de Autor"
      className="fixed bottom-6 right-6 z-[9999] flex items-center gap-3 rounded-full bg-amber-600 px-5 py-4 text-sm font-bold text-white shadow-2xl transition-all duration-300 hover:scale-105 hover:bg-amber-700"
    >
      <span className="text-xl">🎨</span>
      <span>Galería de Autor</span>
    </Link>
  );
}
