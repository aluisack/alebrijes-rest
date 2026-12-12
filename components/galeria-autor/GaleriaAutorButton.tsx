
"use client";

import Link from "next/link";

export function GaleriaAutorButton() {
  return (
    <>
      <Link
        href="/galeria-de-autor"
        aria-label="Visitar Galería de Autor"
        className="alebrije-floating-button"
      >
        <span className="alebrije-button-icon" aria-hidden="true">
          ✦
        </span>
        <span className="alebrije-button-text">
          GALERÍA DE AUTOR
        </span>
        <span className="alebrije-button-arrow" aria-hidden="true">
          ↗
        </span>
      </Link>

      <style jsx>{`
        .alebrije-floating-button {
          position: fixed;
          right: 24px;
          bottom: 24px;
          z-index: 99999;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 11px;
          padding: 15px 21px;
          border: 1px solid rgba(255, 210, 160, 0.55);
          border-radius: 50px;
          background: linear-gradient(135deg, #ff8a24, #f36b16 55%, #c94308);
          color: #fff;
          text-decoration: none;
          font-family: Arial, sans-serif;
          font-size: 12px;
          font-weight: 900;
          letter-spacing: 1.3px;
          box-shadow:
            0 8px 25px rgba(243, 107, 22, 0.35),
            0 0 18px rgba(243, 107, 22, 0.25);
          transition:
            transform 0.3s ease,
            box-shadow 0.3s ease,
            filter 0.3s ease;
          animation: alebrijeFloat 3s ease-in-out infinite;
        }

        .alebrije-floating-button:hover {
          transform: translateY(-6px) scale(1.04);
          filter: brightness(1.12);
          box-shadow:
            0 12px 35px rgba(243, 107, 22, 0.5),
            0 0 30px rgba(255, 138, 36, 0.55);
        }

        .alebrije-floating-button:focus-visible {
          outline: 3px solid #fff;
          outline-offset: 5px;
        }

        .alebrije-button-icon {
          font-size: 21px;
          animation: alebrijeSpin 7s linear infinite;
        }

        .alebrije-button-arrow {
          font-size: 17px;
          transition: transform 0.3s ease;
        }

        .alebrije-floating-button:hover .alebrije-button-arrow {
          transform: translate(3px, -3px);
        }

        @keyframes alebrijeFloat {
          0%, 100% {
            translate: 0 0;
          }
          50% {
            translate: 0 -5px;
          }
        }

        @keyframes alebrijeSpin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 600px) {
          .alebrije-floating-button {
            right: 14px;
            bottom: 14px;
            padding: 13px 16px;
            gap: 8px;
            font-size: 10px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .alebrije-floating-button,
          .alebrije-button-icon {
            animation: none;
            transition: none;
          }
        }
      `}</style>
    </>
  );
}
