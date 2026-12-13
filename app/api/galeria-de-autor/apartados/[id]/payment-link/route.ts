
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(
  _request: NextRequest,
  context: RouteContext
) {
  // 1. Exigir una sesión autenticada.
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json(
      { error: "Debes iniciar sesión." },
      { status: 401 }
    );
  }

  // 2. Solo ADMIN puede solicitar enlaces de pago.
  if (session.user.rol !== "ADMIN") {
    return NextResponse.json(
      { error: "No tienes permisos para generar enlaces de pago." },
      { status: 403 }
    );
  }

  // 3. Bloqueo preventivo de pagos reales.
  if (process.env.PEY_ENABLE_LIVE_PAYMENTS !== "true") {
    return NextResponse.json(
      {
        error: "La generación de pagos está desactivada temporalmente.",
        paymentsEnabled: false,
      },
      { status: 503 }
    );
  }

  const apiKey = process.env.PEY_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "Configuración de pagos incompleta." },
      { status: 503 }
    );
  }

  try {
    const { id } = await context.params;

    const apartado = await prisma.apartadoAutor.findUnique({
      where: { id },
      include: { obra: true },
    });

    if (!apartado) {
      return NextResponse.json(
        { error: "Apartado no encontrado." },
        { status: 404 }
      );
    }

    if (apartado.estado !== "PENDIENTE_PAGO") {
      return NextResponse.json(
        { error: "Este apartado no está pendiente de pago." },
        { status: 409 }
      );
    }

    if (apartado.paymentUrl && apartado.peyPaymentLinkId) {
      return NextResponse.json({
        ok: true,
        paymentUrl: apartado.paymentUrl,
        reused: true,
      });
    }

    const origin = process.env.NEXTAUTH_URL;

    if (!origin || !origin.startsWith("https://")) {
      return NextResponse.json(
        { error: "La URL pública HTTPS no está configurada." },
        { status: 503 }
      );
    }

    const response = await fetch(
      "https://api.pey.mx/payment-link/create",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          amount: Number(apartado.anticipo.toString()),
          successUrl: `${origin}/galeria-de-autor?payment=return`,
          backUrl: `${origin}/galeria-de-autor?payment=cancelled`,
          hasTip: false,
          clientReferenceId: apartado.id,
          isMultiplePayments: false,
          metadata: {
            apartadoId: apartado.id,
            obraId: apartado.obraId,
          },
        }),
        cache: "no-store",
      }
    );

    const result = await response.json();

    if (!response.ok || !result.id || !result.url) {
      console.error("Error de Pey al crear payment link:", result);

      return NextResponse.json(
        { error: "Pey no pudo crear el enlace de pago." },
        { status: 502 }
      );
    }

    const updated = await prisma.apartadoAutor.updateMany({
      where: {
        id: apartado.id,
        estado: "PENDIENTE_PAGO",
        peyPaymentLinkId: null,
      },
      data: {
        peyPaymentLinkId: result.id,
        paymentUrl: result.url,
      },
    });

    if (updated.count !== 1) {
      console.error(
        "No se pudo asociar el link al apartado:",
        apartado.id
      );

      return NextResponse.json(
        {
          error:
            "El enlace fue creado, pero no pudo asociarse al apartado. Requiere revisión.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      ok: true,
      paymentUrl: result.url,
      paymentLinkId: result.id,
      reused: false,
    });
  } catch (error) {
    console.error("Error al preparar pago de autor:", error);

    return NextResponse.json(
      { error: "No se pudo preparar el pago." },
      { status: 500 }
    );
  }
}
