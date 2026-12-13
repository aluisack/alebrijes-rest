
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { Webhook } from "standardwebhooks";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const transactionSchema = z.object({
  transactionId: z.string().min(1),
  datePaid: z.number().positive(),
  amount: z.number().positive(),
  amountBreakdown: z.object({
    base: z.number().positive(),
    tip: z.number().min(0),
    fee: z.number().min(0),
  }),
});

const payloadSchema = z.object({
  type: z.literal("payment_link.status_updated"),
  paymentLinkId: z.string().min(1),
  clientReferenceId: z.string().min(1),
  status: z.enum(["PROCESSING", "PARTIAL", "PAID"]),
  remainingAmount: z.number().min(0),
  transactions: z.array(transactionSchema),
});

const toCentavos = (amount: number) =>
  Math.round(amount * 100);

export async function POST(req: NextRequest) {
  const secret = process.env.PEY_WEBHOOK_SECRET;

  if (!secret) {
    console.error("PEY_WEBHOOK_SECRET no configurado.");
    return NextResponse.json(
      { error: "Webhook no configurado" },
      { status: 500 }
    );
  }

  const rawBody = await req.text();

  const headers = {
    "webhook-id": req.headers.get("webhook-id") ?? "",
    "webhook-timestamp": req.headers.get("webhook-timestamp") ?? "",
    "webhook-signature": req.headers.get("webhook-signature") ?? "",
  };

  if (
    !headers["webhook-id"] ||
    !headers["webhook-timestamp"] ||
    !headers["webhook-signature"]
  ) {
    return NextResponse.json(
      { error: "Faltan encabezados de firma" },
      { status: 400 }
    );
  }

  let verified: unknown;

  try {
    verified = new Webhook(secret).verify(rawBody, headers);
  } catch {
    console.error("Firma de webhook inválida.");
    return NextResponse.json(
      { error: "Firma inválida" },
      { status: 401 }
    );
  }

  const parsed = payloadSchema.safeParse(verified);

  if (!parsed.success) {
    console.error("Payload de Pey inválido.");
    return NextResponse.json(
      { error: "Payload inválido" },
      { status: 400 }
    );
  }

  const event = parsed.data;

  if (event.status !== "PAID" || event.remainingAmount !== 0) {
    return NextResponse.json({
      received: true,
      updated: false,
      reason: "Pago todavía no completado",
    });
  }

  if (event.transactions.length !== 1) {
    console.error(
      "Pago requiere revisión manual:",
      event.clientReferenceId
    );

    return NextResponse.json({
      received: true,
      updated: false,
      reason: "Pago requiere revisión manual",
    });
  }

  const transaction = event.transactions[0];

  // Validar importes en centavos para evitar errores de decimales.
  const baseCentavos = toCentavos(
    transaction.amountBreakdown.base
  );
  const tipCentavos = toCentavos(
    transaction.amountBreakdown.tip
  );
  const feeCentavos = toCentavos(
    transaction.amountBreakdown.fee
  );
  const totalCentavos = toCentavos(transaction.amount);

  if (
    ![
      baseCentavos,
      tipCentavos,
      feeCentavos,
      totalCentavos,
    ].every(Number.isSafeInteger) ||
    totalCentavos !== baseCentavos + tipCentavos + feeCentavos
  ) {
    console.error(
      "Desglose del importe no coincide:",
      event.clientReferenceId
    );

    return NextResponse.json(
      { error: "El desglose del importe no coincide" },
      { status: 409 }
    );
  }

  try {
    const apartado = await prisma.apartadoAutor.findUnique({
      where: { id: event.clientReferenceId },
      select: {
        id: true,
        anticipo: true,
        estado: true,
        peyPaymentLinkId: true,
      },
    });

    if (!apartado) {
      console.error("Apartado no encontrado:", event.clientReferenceId);
      return NextResponse.json(
        { error: "Apartado no encontrado" },
        { status: 404 }
      );
    }

    if (apartado.peyPaymentLinkId !== event.paymentLinkId) {
      console.error("Payment link no coincide:", apartado.id);
      return NextResponse.json(
        { error: "El link no corresponde al apartado" },
        { status: 409 }
      );
    }

    const anticipoCentavos = toCentavos(
      Number(apartado.anticipo.toString())
    );

    if (
      !Number.isSafeInteger(anticipoCentavos) ||
      baseCentavos !== anticipoCentavos
    ) {
      console.error("Importe del anticipo no coincide:", apartado.id);
      return NextResponse.json(
        { error: "El importe recibido no coincide con el anticipo" },
        { status: 409 }
      );
    }

    if (apartado.estado === "ANTICIPO_PAGADO") {
      return NextResponse.json({
        received: true,
        updated: false,
        duplicate: true,
      });
    }

    if (apartado.estado !== "PENDIENTE_PAGO") {
      return NextResponse.json({
        received: true,
        updated: false,
        reason: "El apartado ya no está pendiente",
      });
    }

    const existingTransaction =
      await prisma.apartadoAutor.findFirst({
        where: {
          peyTransactionId: transaction.transactionId,
        },
        select: { id: true },
      });

    if (existingTransaction) {
      return NextResponse.json({
        received: true,
        updated: false,
        duplicate: true,
      });
    }

    const result = await prisma.apartadoAutor.updateMany({
      where: {
        id: apartado.id,
        estado: "PENDIENTE_PAGO",
        peyPaymentLinkId: event.paymentLinkId,
        peyTransactionId: null,
      },
      data: {
        estado: "ANTICIPO_PAGADO",
        peyTransactionId: transaction.transactionId,
        paidAt: new Date(transaction.datePaid * 1000),
      },
    });

    if (result.count !== 1) {
      return NextResponse.json({
        received: true,
        updated: false,
        reason: "El apartado cambió durante el procesamiento",
      });
    }

    console.info("Anticipo confirmado:", apartado.id);

    return NextResponse.json({
      received: true,
      updated: true,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json({
        received: true,
        updated: false,
        duplicate: true,
      });
    }

    console.error("Error procesando webhook de Pey:", error);

    return NextResponse.json(
      { error: "No se pudo procesar el pago" },
      { status: 500 }
    );
  }
}
