import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (session.isImpersonating) return NextResponse.json({ error: "read_only_preview" }, { status: 403 });
  const { id } = await context.params;
  const existing = await prisma.importantDate.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if ((existing.seedKey && session.loginId !== "ryan") || (existing.visibility !== "both" && existing.createdById !== session.actorUserId && session.loginId !== "ryan")) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const data = parseDate(body);
  if (!data) return NextResponse.json({ error: "Check the name and date." }, { status: 400 });
  const date = await prisma.importantDate.update({ where: { id }, data });
  return NextResponse.json({ date });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (session.isImpersonating) return NextResponse.json({ error: "read_only_preview" }, { status: 403 });
  const { id } = await context.params;
  const existing = await prisma.importantDate.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if ((existing.seedKey && session.loginId !== "ryan") || (existing.visibility !== "both" && existing.createdById !== session.actorUserId && session.loginId !== "ryan")) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  await prisma.importantDate.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

function parseDate(body: Record<string, unknown>) {
  const title = String(body.title ?? "").trim();
  const kind = String(body.kind ?? "important");
  const month = Number(body.month), day = Number(body.day);
  const year = body.year === null || body.year === "" || body.year === undefined ? null : Number(body.year);
  const visibility = ["both", "ryan", "lisa"].includes(String(body.visibility)) ? String(body.visibility) : "both";
  const validDate = Number.isInteger(month) && Number.isInteger(day) && month >= 1 && month <= 12 && day >= 1 && day <= new Date(Date.UTC(2000, month, 0)).getUTCDate();
  if (!title || title.length > 120 || !["birthday", "anniversary", "memorial", "important"].includes(kind) || !validDate || (year !== null && (!Number.isInteger(year) || year < 1800 || year > 2200))) return null;
  return { title, kind, month, day, year, repeatsYearly: Boolean(body.repeatsYearly), visibility, isInMemory: Boolean(body.isInMemory), notes: String(body.notes ?? "").slice(0, 500) || null };
}
