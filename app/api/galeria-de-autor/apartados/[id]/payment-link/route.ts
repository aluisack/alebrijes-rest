import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { verifyCheckoutToken } from "@/lib/apartado-checkout";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const PAYMENT_LINK_LOCK_SECONDS = 90;

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  let lockToken: string | null = null;


  try {
    const { id } = await context.params;

    const session = await getServerSession(authOptions);
    const isAdmin = session?.user?.rol === "ADMIN";

    const authorization = request.headers.get("authorization");
    const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];

    const validCheckoutToken = token
      ? verifyCheckoutToken(token, id)
      : false;

    if (!isAdmin && !validCheckoutToken) {
      return NextResponse.json(
        { error: "No tienes autorización para este apartado." },
        { status: 401 }
      );
    }

    if (process.env.PEY_ENABLE_LIVE_PAYMENTS !== "true") {
      return NextResponse.json(
        {
          error: "Los pagos reales todavía están desactivados.",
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
        { error: "Este apartado ya no está pendiente de pago." },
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
    lockToken = randomUUID();

const now = new Date();
const lockExpiresAt = new Date(
  now.getTime() + PAYMENT_LINK_LOCK_SECONDS * 1000
);

const lockResult = await prisma.apartadoAutor.updateMany({
  where: {
    id: apartado.id,
    estado: "PENDIENTE_PAGO",
    peyPaymentLinkId: null,
    OR: [
      { paymentLinkLockExpiresAt: null },
      { paymentLinkLockExpiresAt: { lt: now } },
    ],
  },
  data: {
    paymentLinkLockToken: lockToken,
    paymentLinkLockExpiresAt: lockExpiresAt,
  },
});

if (lockResult.count !== 1) {
  lockToken = null;

  const current = await prisma.apartadoAutor.findUnique({
    where: { id: apartado.id },
    select: {
      paymentUrl: true,
      peyPaymentLinkId: true,
    },
  });

  if (current?.paymentUrl && current.peyPaymentLinkId) {
    return NextResponse.json({
      ok: true,
      paymentUrl: current.paymentUrl,
      reused: true,
    });
  }

  return NextResponse.json(
    { error: "Ya se está preparando el enlace de pago. Inténtalo nuevamente en unos segundos." },
    { status: 409 }
  );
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
        signal: AbortSignal.timeout(30_000),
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

    if (
      !response.ok ||
      typeof result.id !== "string" ||
      typeof result.url !== "string"
    ) {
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
  paymentLinkLockToken: lockToken,
       },
     data: {
  peyPaymentLinkId: result.id,
  paymentUrl: result.url,
  paymentLinkLockToken: null,
  paymentLinkLockExpiresAt: null,
       },
    });

    if (updated.count !== 1) {
      const current = await prisma.apartadoAutor.findUnique({
        where: { id: apartado.id },
        select: {
          peyPaymentLinkId: true,
          paymentUrl: true,
        },
      });

      if (current?.paymentUrl && current.peyPaymentLinkId) {
        return NextResponse.json({
          ok: true,
          paymentUrl: current.paymentUrl,
          reused: true,
        });
      }

      console.error("No se pudo asociar el link:", apartado.id);

      return NextResponse.json(
        { error: "El enlace requiere revisión manual." },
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
  } finally {
    if (lockToken) {
      try {
        const { id } = await context.params;

        await prisma.apartadoAutor.updateMany({
          where: {
            id,
            paymentLinkLockToken: lockToken,
          },
          data: {
            paymentLinkLockToken: null,
            paymentLinkLockExpiresAt: null,
          },
        });
      } catch (error) {
        console.error("No se pudo liberar el bloqueo del pago:", error);
      }
    }
  }
}
