import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createCheckoutToken } from "@/lib/apartado-checkout";

export const runtime = "nodejs";

const solicitudSchema = z.object({
  obraId: z.string().min(1).max(100),
  nombreComprador: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  telefono: z.string().trim().max(30).optional().or(z.literal("")),
});

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El contenido de la solicitud no es válido." },
      { status: 400 }
    );
  }

  const parsed = solicitudSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Revisa tu nombre, correo y datos de la obra." },
      { status: 400 }
    );
  }

  const { obraId, nombreComprador, email, telefono } = parsed.data;

  try {
const checkoutSecret = process.env.APARTADO_CHECKOUT_SECRET;

if (!checkoutSecret || checkoutSecret.length < 32) {
  console.error("APARTADO_CHECKOUT_SECRET no configurada o inválida.");
  return NextResponse.json(
    { error: "El sistema de apartados no está configurado correctamente." },
    { status: 503 }
  );
}
    const obra = await prisma.obraAutor.findFirst({
      where: { id: obraId, activa: true },
      select: { id: true, nombre: true, precio: true },
    });

    if (!obra) {
      return NextResponse.json(
        { error: "Esta obra ya no está disponible para apartados." },
        { status: 404 }
      );
    }

    // El precio siempre se toma de la base de datos, nunca del navegador.
    // Trabajamos en centavos para evitar errores de redondeo.
    const precioCentavos = Math.round(Number(obra.precio) * 100);

    if (!Number.isSafeInteger(precioCentavos) || precioCentavos <= 0) {
      console.error("Precio inválido en ObraAutor:", obra.id);
      return NextResponse.json(
        { error: "No fue posible calcular el importe de esta obra." },
        { status: 500 }
      );
    }

    const anticipoCentavos = Math.round((precioCentavos * 30) / 100);
    const saldoCentavos = precioCentavos - anticipoCentavos;

    const aPesos = (centavos: number) =>
      new Prisma.Decimal((centavos / 100).toFixed(2));

    const apartado = await prisma.apartadoAutor.create({
      data: {
        obraId: obra.id,
        nombreComprador,
        email: email.toLowerCase(),
        telefono: telefono || null,
        precioTotal: aPesos(precioCentavos),
        anticipo: aPesos(anticipoCentavos),
        saldo: aPesos(saldoCentavos),
        estado: "PENDIENTE_PAGO",
      },
      select: {
        id: true,
        precioTotal: true,
        anticipo: true,
        saldo: true,
        estado: true,
        createdAt: true,
      },
    });
        const checkoutToken = createCheckoutToken(apartado.id);

    return NextResponse.json(
      {
        ok: true,
        apartado: {
          id: apartado.id,
          obra: obra.nombre,
          precioTotal: apartado.precioTotal.toString(),
          anticipo: apartado.anticipo.toString(),
          saldo: apartado.saldo.toString(),
          estado: apartado.estado,
          createdAt: apartado.createdAt.toISOString(),
	  checkoutToken,
        },
        mensaje:
          "Tu solicitud quedó registrada y está pendiente de pago. Esta operación no realizó ningún cobro.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error al registrar apartado de autor:", error);
    return NextResponse.json(
      { error: "No pudimos registrar tu solicitud. Inténtalo nuevamente." },
      { status: 500 }
    );
  }
}
