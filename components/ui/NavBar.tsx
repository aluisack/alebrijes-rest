
"use client";

import Link from "next/link";
import { useSession, signIn, signOut } from "next-auth/react";

export function NavBar() {
  const { data: session } = useSession();

  return (
    <nav className="fixed top-0 left-0 right-0 z-40
      bg-stone-50/95 backdrop-blur-md
      border-b border-orange-100">

      <div className="max-w-6xl mx-auto px-4 h-14
        flex items-center justify-between">

        {/* Logotipo */}
        <Link
          href="/"
          className="font-display text-lg text-stone-900
            hover:opacity-80 transition-opacity"
        >
          alebrijes
          <span className="text-[#F36B16] font-semibold">
            .rest
          </span>
        </Link>

        {/* Navegación */}
        <div className="flex items-center gap-4">

          {session ? (
            <>
              {session.user.rol === "ARTESANO" && (
                <Link
                  href="/mis-piezas"
                  className="text-xs text-stone-600
                    hover:text-[#F36B16]
                    transition-colors hidden md:block"
                >
                  Mis piezas
                </Link>
              )}

              {session.user.rol === "PROMOTOR" && (
                <Link
                  href="/catalogo"
                  className="text-xs text-stone-600
                    hover:text-[#F36B16]
                    transition-colors hidden md:block"
                >
                  Mi catálogo
                </Link>
              )}

              <button
                onClick={() => signOut()}
                className="text-xs text-stone-500
                  hover:text-[#E85A0C]
                  transition-colors"
              >
                Salir
              </button>
            </>
          ) : (
            <button
              onClick={() => signIn("google")}
              className="text-xs font-medium
                text-white bg-[#F36B16]
                hover:bg-[#E85A0C]
                shadow-sm shadow-orange-200
                rounded-full px-4 py-2
                transition-all duration-300
                hover:shadow-md hover:shadow-orange-300/50
                active:scale-95"
            >
              Soy artesano
            </button>
          )}

        </div>
      </div>
    </nav>
  );
}
