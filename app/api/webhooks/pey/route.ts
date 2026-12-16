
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

async function guardarIncidenciaPago({
  webhookId,
  event,
  motivo,
}: {
  webhookId: string;
  event: z.infer<typeof payloadSchema>;
  motivo: string;
}) {
  const apartado = await prisma.apartadoAutor.findUnique({
    where: { id: event.clientReferenceId },
    select: { id: true },
  });

  await prisma.incidenciaPagoPey.upsert({
    where: { webhookId },
    create: {
      webhookId,
      apartadoId: apartado?.id ?? null,
      paymentLinkId: event.paymentLinkId,
      motivo,
      payload: event as unknown as Prisma.InputJsonValue,
    },
    update: {},
  });
}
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

  try {
    await guardarIncidenciaPago({
      webhookId: headers["webhook-id"],
      event,
      motivo: `Se recibieron ${event.transactions.length} transacciones; se requiere revisión manual.`,
    });
  } catch (error) {
    console.error("No se pudo guardar la incidencia:", error);

    return NextResponse.json(
      { error: "No se pudo registrar la incidencia del pago." },
      { status: 500 }
    );
  }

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

  try {
    await guardarIncidenciaPago({
      webhookId: headers["webhook-id"],
      event,
      motivo: "El importe total no coincide con la suma de base, propina y comisión.",
    });
  } catch (error) {
    console.error("No se pudo guardar la incidencia:", error);

    return NextResponse.json(
      { error: "No se pudo registrar la incidencia del pago." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { error: "El desglose del importe requiere revisión manual." },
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
        peyTransactionId: true,
      },
    });

    if (!apartado) {
  console.error("Apartado no encontrado:", event.clientReferenceId);

  try {
    await guardarIncidenciaPago({
      webhookId: headers["webhook-id"],
      event,
      motivo: "El apartado indicado por Pey no existe en la base de datos.",
    });
  } catch (error) {
    console.error("No se pudo guardar la incidencia:", error);

    return NextResponse.json(
      { error: "No se pudo registrar la incidencia del pago." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { error: "Apartado no encontrado; pago requiere revisión manual." },
    { status: 409 }
  );
}
if (apartado.peyPaymentLinkId !== event.paymentLinkId) {
  console.error("Payment link no coincide:", apartado.id);

  try {
    await guardarIncidenciaPago({
      webhookId: headers["webhook-id"],
      event,
      motivo: "El enlace de pago recibido no corresponde al apartado.",
    });
  } catch (error) {
    console.error("No se pudo guardar la incidencia:", error);

    return NextResponse.json(
      { error: "No se pudo registrar la incidencia del pago." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { error: "El enlace de pago requiere revisión manual." },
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

  try {
    await guardarIncidenciaPago({
      webhookId: headers["webhook-id"],
      event,
      motivo: "El importe base recibido no coincide con el anticipo registrado.",
    });
  } catch (error) {
    console.error("No se pudo guardar la incidencia:", error);

    return NextResponse.json(
      { error: "No se pudo registrar la incidencia del pago." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { error: "El importe recibido requiere revisión manual." },
    { status: 409 }
  );
}


 if (apartado.estado === "ANTICIPO_PAGADO") {
  if (apartado.peyTransactionId === transaction.transactionId) {
    return NextResponse.json({
      received: true,
      updated: false,
      duplicate: true,
    });
  }

  try {
    await guardarIncidenciaPago({
      webhookId: headers["webhook-id"],
      event,
      motivo:
        "El apartado ya tiene un anticipo confirmado con otro identificador de transacción.",
    });
  } catch (error) {
    console.error("No se pudo guardar la incidencia:", error);
    return NextResponse.json(
      { error: "No se pudo registrar la incidencia del pago." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      received: true,
      updated: false,
      reason: "El apartado ya tiene otra transacción confirmada; requiere revisión manual.",
    },
    { status: 409 }
  );
}
    if (apartado.estado !== "PENDIENTE_PAGO") {
  try {
    await guardarIncidenciaPago({
      webhookId: headers["webhook-id"],
      event,
      motivo: `El apartado tiene estado ${apartado.estado}; no está pendiente de pago.`,
    });
  } catch (error) {
    console.error("No se pudo guardar la incidencia:", error);

    return NextResponse.json(
      { error: "No se pudo registrar la incidencia del pago." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    received: true,
    updated: false,
    reason: "El apartado requiere revisión manual",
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
      if (existingTransaction.id === apartado.id) {
        return NextResponse.json({
          received: true,
          updated: false,
          duplicate: true,
        });
      }

      await guardarIncidenciaPago({
        webhookId: headers["webhook-id"],
        event,
        motivo:
          "El identificador de transacción ya está asociado a otro apartado.",
      });

      return NextResponse.json(
        {
          received: true,
          updated: false,
          reason: "La transacción requiere revisión manual.",
        },
        { status: 409 }
      );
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
  try {
    await guardarIncidenciaPago({
      webhookId: headers["webhook-id"],
      event,
      motivo: "El apartado cambió durante el procesamiento y no se pudo confirmar el anticipo.",
    });
  } catch (error) {
    console.error("No se pudo guardar la incidencia:", error);

    return NextResponse.json(
      { error: "No se pudo registrar la incidencia del pago." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    received: true,
    updated: false,
    reason: "El apartado requiere revisión manual",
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
      const transactionOwner = await prisma.apartadoAutor.findFirst({
        where: {
          peyTransactionId: event.transactions[0]?.transactionId,
        },
        select: { id: true },
      });

      if (transactionOwner?.id === event.clientReferenceId) {
        return NextResponse.json({
          received: true,
          updated: false,
          duplicate: true,
        });
      }

      if (transactionOwner) {
        try {
          await guardarIncidenciaPago({
            webhookId: headers["webhook-id"],
            event,
            motivo:
              "El identificador de transacción ya está asociado a otro apartado.",
          });
        } catch (incidentError) {
          console.error("No se pudo guardar la incidencia:", incidentError);

          return NextResponse.json(
            { error: "No se pudo registrar la incidencia del pago." },
            { status: 500 }
          );
        }

        return NextResponse.json(
          {
            received: true,
            updated: false,
            reason: "La transacción requiere revisión manual.",
          },
          { status: 409 }
        );
      }

      console.error("Conflicto de unicidad no identificado:", error);
      return NextResponse.json(
        { error: "Conflicto de datos al procesar el pago." },
        { status: 500 }
      );
    }

    console.error("Error procesando webhook de Pey:", error);

    return NextResponse.json(
      { error: "No se pudo procesar el pago" },
      { status: 500 }
    );
  }
}
