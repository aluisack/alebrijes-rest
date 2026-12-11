
"use client";

import Link from "next/link";

export function GaleriaAutorButton() {
  return (
    <Link
      href="/galeria-de-autor"
      aria-label="Visitar Galería de Autor"
      style={{
        position: "fixed",
        right: "24px",
        bottom: "24px",
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        gap: "10px",
        padding: "16px 22px",
        borderRadius: "999px",
        background: "#b45309",
        color: "#ffffff",
        fontSize: "15px",
        fontWeight: 700,
        textDecoration: "none",
        boxShadow: "0 8px 30px rgba(0,0,0,.3)",
      }}
    >
      <span>🎨</span>
      Galería de Autor
    </Link>
  );
}
