import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { config } from "dotenv";

config({ path: ".env.local" });

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 12);

  const user = await prisma.user.upsert({
    where: { email: "seller@sellsnap.dev" },
    update: {},
    create: {
      email: "seller@sellsnap.dev",
      name: "Demo Seller",
      businessName: "Demo Store",
      passwordHash,
      products: {
        create: [
          {
            name: "Demo Product",
            description: "A great product",
            price: 500000, // 5000 NGN
            imageUrl: "https://public.blob.vercel-storage.com/demo.webp",
                slug: "demo-product",
          },
        ],
      },
    },
  });

  console.log({ user });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
