
import { GaleriaAutor } from "@/components/galeria-autor/GaleriaAutor";
import { prisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Galería de Autor | Alebrijes REST",
  description:
    "Una experiencia de arte, color y tradición inspirada en Oaxaca.",
};

export default async function GaleriaDeAutorPage() {
  const obrasDB = await prisma.obraAutor.findMany({
    where: {
      activa: true,
    },
    select: {
      id: true,
      nombre: true,
      slug: true,
      descripcion: true,
      imagenUrl: true,
      precio: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  const obras = obrasDB.map((obra) => ({
    ...obra,
    precio: obra.precio.toString(),
  }));

  return <GaleriaAutor obras={obras} />;
}
