import Link from "next/link";

export function GaleriaAutorButton() {
  return (
    <Link
      href="/galeria-de-autor"
      aria-label="Explorar la Galería de Autor"
      className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-full bg-stone-950 px-5 py-3 text-xs uppercase tracking-widest text-white shadow-xl transition hover:-translate-y-1 hover:bg-[#F36B16]"
    >
      <span className="text-lg" aria-hidden="true">✳</span>
      <span>Galería de autor</span>
    </Link>
  );
}
