
"use client";
import { usePathname } from "next/navigation";

import Link from "next/link";

export function GaleriaAutorButton() {
  const pathname = usePathname();

  if (pathname === "/galeria-de-autor") {
    return null;
  }

  return (
    <Link
      href="/galeria-de-autor"
      aria-label="Visitar Galería de Autor"
      className="alebrije-floating-button"
    >
      <span className="alebrije-button-icon">✺</span>
      <span className="alebrije-button-label">
        GALERÍA DE AUTOR
      </span>
      <span className="alebrije-button-arrow">↗</span>

      <style jsx global>{`
        .alebrije-floating-button {
          position: fixed !important;
          right: 28px !important;
          bottom: 28px !important;
          top: auto !important;
          left: auto !important;
          z-index: 2147483647 !important;

          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          gap: 12px !important;

          width: auto !important;
          min-height: 60px !important;
          padding: 0 24px !important;

          border: 2px solid #ffd18a !important;
          border-radius: 50px !important;

          background: linear-gradient(
            135deg,
            #ffbd45 0%,
            #ff7a18 48%,
            #d9470b 100%
          ) !important;

          color: #fff !important;
          text-decoration: none !important;
          font-family: Arial, sans-serif !important;
          font-size: 12px !important;
          font-weight: 900 !important;
          letter-spacing: 1.5px !important;

          box-shadow:
            0 0 0 5px rgba(255, 133, 24, 0.12),
            0 8px 25px rgba(220, 76, 0, 0.4),
            0 0 35px rgba(255, 145, 30, 0.35) !important;

          animation: alebrijeFloat 3s ease-in-out infinite;
          isolation: isolate;
          transition: box-shadow 0.3s ease, filter 0.3s ease !important;
        }

        .alebrije-floating-button:hover {
          filter: brightness(1.12);
          box-shadow:
            0 0 0 7px rgba(255, 133, 24, 0.16),
            0 12px 35px rgba(220, 76, 0, 0.55),
            0 0 45px rgba(255, 145, 30, 0.55) !important;
        }

        .alebrije-button-icon {
          font-size: 27px;
          line-height: 1;
          animation: alebrijeSpin 9s linear infinite;
        }

        .alebrije-button-arrow {
          font-size: 21px;
          transition: transform 0.3s ease;
        }

        .alebrije-floating-button:hover .alebrije-button-arrow {
          transform: translate(4px, -4px);
        }

        @keyframes alebrijeFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-7px); }
        }

        @keyframes alebrijeSpin {
          to { transform: rotate(360deg); }
        }

        @media (max-width: 600px) {
          .alebrije-floating-button {
            right: 15px !important;
            bottom: 15px !important;
            min-height: 54px !important;
            padding: 0 17px !important;
            gap: 9px !important;
            font-size: 10px !important;
          }

          .alebrije-button-icon {
            font-size: 23px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .alebrije-floating-button,
          .alebrije-button-icon {
            animation: none !important;
          }
        }
      `}</style>
    </Link>
  );
}
