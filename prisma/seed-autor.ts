import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const obras = [
  {
    nombre: "Alebrije 01",
    slug: "alebrije-01",
    descripcion: "ReproducciÃ³n de la GalerÃ­a de Autor.",
    imagenUrl: "/images/alebrijes/alebrije-01.jpg",
    precio: 11.01, // Precio de prueba autorizado
  },
  {
    nombre: "Alebrije 02",
    slug: "alebrije-02",
    descripcion: "ReproducciÃ³n de la GalerÃ­a de Autor.",
    imagenUrl: "/images/alebrijes/alebrije-02.jpg",
    precio: 2500,
  },
  {
    nombre: "Alebrije 03",
    slug: "alebrije-03",
    descripcion: "ReproducciÃ³n de la GalerÃ­a de Autor.",
    imagenUrl: "/images/alebrijes/alebrije-03.jpg",
    precio: 1500,
  },
  {
    nombre: "Alebrije 04",
    slug: "alebrije-04",
    descripcion: "ReproducciÃ³n de la GalerÃ­a de Autor.",
    imagenUrl: "/images/alebrijes/alebrije-04.jpg",
    precio: 2500,
  },
  {
    nombre: "Alebrije 05",
    slug: "alebrije-05",
    descripcion: "ReproducciÃ³n de la GalerÃ­a de Autor.",
    imagenUrl: "/images/alebrijes/alebrije-05.jpg",
    precio: 4500,
  },
  {
    nombre: "Alebrije 06",
    slug: "alebrije-06",
    descripcion: "ReproducciÃ³n de la GalerÃ­a de Autor.",
    imagenUrl: "/images/alebrijes/alebrije-06.png",
    precio: 3500,
  },
];

async function main() {
  for (const obra of obras) {
    await prisma.obraAutor.upsert({
      where: { slug: obra.slug },
      update: {
        nombre: obra.nombre,
        descripcion: obra.descripcion,
        imagenUrl: obra.imagenUrl,
        precio: obra.precio,
        activa: true,
      },
      create: {
        ...obra,
        activa: true,
      },
    });

    console.log(`Obra registrada: ${obra.nombre}`);
  }

  console.log("Carga de GalerÃ­a de Autor terminada.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
