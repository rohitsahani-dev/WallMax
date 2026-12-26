import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

import { demoWallpapers } from "../src/lib/demo-data";

const prisma = new PrismaClient();

async function main() {
  const isProd = process.env.NODE_ENV === "production";
  const adminEmail = (process.env.ADMIN_EMAIL ?? (isProd ? "" : "admin@wallmax.com"))
    .trim()
    .toLowerCase();
  const adminPassword =
    process.env.ADMIN_PASSWORD ?? (isProd ? "" : "ChangeThisStrongPassword123!");
  const adminName = (process.env.ADMIN_NAME ?? "wallMax Admin").trim();

  if (!adminEmail || !adminPassword) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be set before seeding in production.");
  }
  if (isProd && adminPassword === "ChangeThisStrongPassword123!") {
    throw new Error("Refusing to seed default placeholder ADMIN_PASSWORD in production.");
  }

  const password = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { name: adminName, password, role: "ADMIN" },
    create: {
      name: adminName,
      email: adminEmail,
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
