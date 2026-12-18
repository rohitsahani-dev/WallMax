import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

import { demoWallpapers } from "../src/lib/demo-data";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL ?? "admin@ssinteriors.com";
  const adminPassword = process.env.ADMIN_PASSWORD ?? "ChangeThisStrongPassword123!";
  const adminName = process.env.ADMIN_NAME ?? "SS Interiors Admin";
  const password = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail.toLowerCase() },
    update: { name: adminName, password, role: "ADMIN" },
    create: {
      name: adminName,
      email: adminEmail.toLowerCase(),
      password,
      role: "ADMIN"
    }
  });

  for (const wallpaper of demoWallpapers) {
    const created = await prisma.wallpaper.upsert({
      where: { slug: wallpaper.slug },
      update: {
        name: wallpaper.name,
        description: wallpaper.description,
        price: wallpaper.price,
        stock: wallpaper.stock,
        category: wallpaper.category,
        featured: wallpaper.featured,
        views: wallpaper.views
      },
      create: {
        name: wallpaper.name,
        slug: wallpaper.slug,
        description: wallpaper.description,
        price: wallpaper.price,
        stock: wallpaper.stock,
        category: wallpaper.category,
        featured: wallpaper.featured,
        views: wallpaper.views
      }
    });

    await prisma.wallpaperImage.deleteMany({ where: { wallpaperId: created.id } });
    await prisma.wallpaperImage.createMany({
      data: wallpaper.images.map((image) => ({
        wallpaperId: created.id,
        imageUrl: image.imageUrl,
        alt: image.alt ?? wallpaper.name,
        type: image.type
      }))
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
