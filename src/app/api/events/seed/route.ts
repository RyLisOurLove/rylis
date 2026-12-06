import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

const plans = [
  { key: "rylis-2026-counseling-eunike", title: "Counseling · Mba Eunike", category: "mental", start: "2026-12-10T20:00:00+07:00", end: "2026-12-10T21:00:00+07:00", location: "", visibility: "ryan", attendees: ["ryan"] },
  { key: "rylis-2026-fellowship-im", title: "Fellowship IM", category: "lainnya", start: "2026-12-08T18:00:00+07:00", end: "2026-12-08T22:30:00+07:00", location: "", visibility: "both", attendees: ["ryan", "lisa"] },
  { key: "rylis-2026-fellowship-cgf03", title: "Fellowship CGF03", category: "lainnya", start: "2026-12-11T18:00:00+07:00", end: "2026-12-11T22:30:00+07:00", location: "", visibility: "both", attendees: ["ryan", "lisa"] },
  { key: "rylis-2026-once-upon-symphony", title: "Once Upon a Symphony · Rumah Orkestra Jogja", category: "lainnya", start: "2026-12-19T19:15:00+07:00", end: "2026-12-19T22:00:00+07:00", location: "GOR UNY", visibility: "both", attendees: ["ryan", "lisa"] },
] as const;

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (session.loginId !== "ryan" || session.isImpersonating) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const users = await prisma.user.findMany({ where: { loginId: { in: ["ryan", "lisa"] } }, select: { id: true, loginId: true } });
  const userIds = new Map(users.map((user) => [user.loginId, user.id]));
  const creatorId = userIds.get("ryan");
  if (!creatorId || !userIds.has("lisa")) return NextResponse.json({ error: "family_accounts_not_found" }, { status: 404 });
  let added = 0;
  for (const item of plans) {
    const sourceKey = item.key;
    const existed = await prisma.event.findUnique({ where: { sourceKey }, select: { id: true } });
    if (!existed) added++;
    await prisma.event.upsert({
      where: { sourceKey },
      update: {},
      create: {
        sourceKey, title: item.title, category: item.category, allDay: false,
        startAt: new Date(item.start), endAt: new Date(item.end), location: item.location || null,
        visibility: item.visibility, createdById: creatorId,
        attendees: { create: item.attendees.map((loginId) => ({ userId: userIds.get(loginId)! })) },
      },
    });
  }
  return NextResponse.json({ ok: true, added });
}
