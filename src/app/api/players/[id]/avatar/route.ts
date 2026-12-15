import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { players } from "@/db/schema";
import { attachMissionsToPlayer } from "@/lib/playerService";
import { ensureDatabaseReady } from "@/db/bootstrap";
import { apiErrorResponse } from "@/lib/apiError";

const hexRegex = /^#[0-9a-fA-F]{6}$/;

const avatarSchema = z.object({
  avatarId: z.enum(["boy_1", "boy_2", "boy_3", "girl_1", "girl_2", "girl_3"]),
  shirtStyle: z.enum(["uniform", "jacket", "sporty", "hoodie"]),
  shirtColor: z.string().regex(hexRegex, "Warna baju tidak valid"),
  hairColor: z.string().regex(hexRegex, "Warna rambut tidak valid"),
  skinColor: z.string().regex(hexRegex, "Warna kulit tidak valid").optional(),
  pantsColor: z.string().regex(hexRegex, "Warna celana tidak valid").optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDatabaseReady();
    const { id } = await context.params;
    const playerId = Number(id);
    if (!Number.isInteger(playerId) || playerId <= 0) {
      return NextResponse.json({ error: "ID pemain tidak valid." }, { status: 400 });
    }

    const body = await req.json();
    const parsed = avatarSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data avatar tidak valid." },
        { status: 400 }
      );
    }

    const updateData: Partial<typeof players.$inferInsert> = {
      avatarId: parsed.data.avatarId,
      shirtStyle: parsed.data.shirtStyle,
      shirtColor: parsed.data.shirtColor,
      hairColor: parsed.data.hairColor,
      avatarConfigured: true,
      updatedAt: new Date(),
    };
    if (parsed.data.skinColor) updateData.skinColor = parsed.data.skinColor;
    if (parsed.data.pantsColor) updateData.pantsColor = parsed.data.pantsColor;

    const [updated] = await db
      .update(players)
      .set(updateData)
      .where(eq(players.id, playerId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Pemain tidak ditemukan." }, { status: 404 });
    }

    const profile = await attachMissionsToPlayer(updated);
    return NextResponse.json({ player: profile });
  } catch (err) {
    return apiErrorResponse("PATCH /api/players/[id]/avatar", err, "Gagal menyimpan avatar 3D.");
  }
}
