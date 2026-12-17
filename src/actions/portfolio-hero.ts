"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getPortfolioHero() {
  try {
    const hero = await prisma.portfolioHero.findFirst();
    if (!hero) {
      // Return default content if nothing in DB yet
      return {
        title: "Creative",
        highlight: "Professional",
        description: "Specializing in Photography, Video Editing, DaVinci Resolve, and Blender. Transforming visions into stunning visual experiences.",
      };
    }
    return hero;
  } catch (error) {
    console.error("Failed to fetch portfolio hero:", error);
    return null;
  }
}

export async function updatePortfolioHero(data: {
  title: string;
  highlight: string;
  description: string;
}) {
  try {
    const existingHero = await prisma.portfolioHero.findFirst();

    if (existingHero) {
      await prisma.portfolioHero.update({
        where: { id: existingHero.id },
        data,
      });
    } else {
      await prisma.portfolioHero.create({
        data,
      });
    }

    revalidatePath("/");
    revalidatePath("/admin/portfolio");
    revalidatePath("/admin/settings");
    return { success: true };
  } catch (error) {
    console.error("Failed to update portfolio hero:", error);
    throw new Error("Failed to update hero section");
  }
}
