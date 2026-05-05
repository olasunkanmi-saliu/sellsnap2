import { createId } from "@paralleldrive/cuid2";

import { prisma } from "@/lib/db";
import { slugify } from "@/lib/utils/slugify";

import type { CreateProductInput } from "@/lib/validation/product";
import type { Product } from "@prisma/client";

export async function createProduct(
  userId: string,
  input: CreateProductInput,
): Promise<Product> {
  const baseSlug = slugify(input.name);

  // Ensure unique slug by appending a counter if needed
  let slug = baseSlug;
  let counter = 0;
  while (await prisma.product.findUnique({ where: { slug } })) {
    counter++;
    slug = `${baseSlug}-${counter}`;
  }

  return prisma.product.create({
    data: {
      userId,
      name: input.name,
      description: input.description ?? "",
      price: input.price,
      imageUrl: input.imageUrl,
      slug,
    },
  });
}

export async function getProductBySlug(
  slug: string,
): Promise<(Product & { user: { businessName: string; name: string } }) | null> {
  return prisma.product.findUnique({
    where: { slug },
    include: { user: { select: { businessName: true, name: true } } },
  });
}

export async function getProductsByUser(userId: string): Promise<Product[]> {
  return prisma.product.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

export async function getProductById(
  id: string,
  userId: string,
): Promise<Product | null> {
  return prisma.product.findFirst({
    where: { id, userId },
  });
}

export async function deleteProduct(
  id: string,
  userId: string,
): Promise<Product | null> {
  const product = await prisma.product.findFirst({
    where: { id, userId },
  });

  if (!product) return null;

  await prisma.product.delete({ where: { id } });
  return product;
}

export async function updateProduct(
  id: string,
  userId: string,
  input: Partial<CreateProductInput>,
): Promise<Product | null> {
  const product = await prisma.product.findFirst({
    where: { id, userId },
  });

  if (!product) return null;

  return prisma.product.update({
    where: { id },
    data: input,
  });
}
