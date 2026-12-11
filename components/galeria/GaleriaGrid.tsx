
"use client";
import Link from "next/link";
import Image from "next/image";

interface AlebrijeCard {
  id: string;
  slug: string;
  nombre: string;
  precio: any;
  estado: string;
  fotos: { url: string; urlThumb: string }[];
  artesano: { name: string | null; localidad: string | null };
}

interface Props {
  alebrijes: AlebrijeCard[];
  localSlug?: string;
}

const estadoLabel: Record<string, string> = {
  DISPONIBLE: "Disponible",
  APARTADO: "Apartado",
  VENDIDO: "Vendido",
};

const estadoClass: Record<string, string> = {
  DISPONIBLE: "bg-emerald-100 text-emerald-800",
  APARTADO: "bg-amber-100 text-amber-800",
  VENDIDO: "bg-stone-100 text-stone-500",
};

export function GaleriaGrid({ alebrijes, localSlug }: Props) {
  return (
    <div className="galeria-masonry max-w-6xl mx-auto">
      {alebrijes.map((alebrije, i) => {
        const foto = alebrije.fotos[0];
        const href = `/alebrije/${alebrije.slug}${localSlug ? `?local=${localSlug}` : ""}`;

        return (
          <Link
            key={alebrije.id}
            href={href}
            className="block group relative overflow-hidden bg-stone-100 rounded-sm
              fade-up transition-all duration-300
              hover:shadow-[0_12px_35px_rgba(243,107,22,0.22)]
              hover:ring-2 hover:ring-[#F36B16]
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-[#F36B16]"
            style={{ animationDelay: `${i * 40}ms` }}
          >
            {foto ? (
              <Image
                src={foto.urlThumb || foto.url}
                alt={alebrije.nombre}
                width={400}
                height={533}
                className="w-full object-cover
                  group-hover:scale-105
                  transition-transform duration-700 ease-out"
                sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw"
              />
            ) : (
              <div className="aspect-[3/4] bg-orange-50 flex items-center justify-center">
                <span className="text-[#F36B16] text-xs">
                  Sin fotografía
                </span>
              </div>
            )}

            {/* Degradado de información */}
            <div className="absolute inset-0
              bg-gradient-to-t from-[#24150E]/80 via-transparent to-transparent
              opacity-0 group-hover:opacity-100
              transition-opacity duration-500"
            />

            {/* Nombre y artesano */}
            <div className="absolute bottom-0 left-0 right-0 p-4
              translate-y-3 group-hover:translate-y-0
              opacity-0 group-hover:opacity-100
              transition-all duration-500"
            >
              <p className="text-white text-sm font-semibold truncate">
                {alebrije.nombre}
              </p>
              <p className="text-orange-100 text-xs truncate mt-1">
                {alebrije.artesano.name}
              </p>
              <div className="w-8 h-0.5 bg-[#F36B16] mt-2" />
            </div>

            {/* Estado */}
            {alebrije.estado !== "DISPONIBLE" && (
              <div className="absolute top-3 right-3">
                <span className={`tag text-xs ${estadoClass[alebrije.estado] || "bg-stone-100 text-stone-600"}`}>
                  {estadoLabel[alebrije.estado] || alebrije.estado}
                </span>
              </div>
            )}

            {/* Precio naranja */}
            <div className="absolute bottom-3 left-3">
              <span className="bg-[#F36B16] text-white
                text-xs font-semibold px-3 py-1.5 rounded-full
                shadow-lg shadow-orange-900/20
                group-hover:bg-[#E85A0C]
                transition-colors duration-300"
              >
                ${Number(alebrije.precio).toLocaleString("es-MX")} MXN
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
