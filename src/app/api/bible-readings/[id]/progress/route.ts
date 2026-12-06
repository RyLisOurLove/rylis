import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const reading = await prisma.bibleReadingDay.findUnique({ where: { id }, select: { id: true } });
  if (!reading) return NextResponse.json({ error: "reading not found" }, { status: 404 });

  const body = await req.json();
  const progress = await prisma.bibleReadingProgress.upsert({
    where: { readingDayId_userId: { readingDayId: id, userId: session.userId } },
    update: {
      doneAt: body.done ? new Date() : null,
      notes: typeof body.notes === "string" ? body.notes.slice(0, 12000) : "",
      reflection: typeof body.reflection === "string" ? body.reflection.slice(0, 12000) : "",
      prayer: typeof body.prayer === "string" ? body.prayer.slice(0, 12000) : "",
    },
    create: {
      readingDayId: id,
      userId: session.userId,
      doneAt: body.done ? new Date() : null,
      notes: typeof body.notes === "string" ? body.notes.slice(0, 12000) : "",
      reflection: typeof body.reflection === "string" ? body.reflection.slice(0, 12000) : "",
      prayer: typeof body.prayer === "string" ? body.prayer.slice(0, 12000) : "",
    },
  });

  return NextResponse.json({ progress });
}
