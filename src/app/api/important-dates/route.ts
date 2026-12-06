import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

const STARTER_DATES = [
  { seedKey: "lisa-birthday", title: "Lisa’s birthday", kind: "birthday", month: 4, day: 2, year: 1996, repeatsYearly: true, visibility: "both" },
  { seedKey: "ryan-birthday", title: "Ryan’s birthday", kind: "birthday", month: 10, day: 24, year: 1996, repeatsYearly: true, visibility: "both" },
  { seedKey: "rylis-anniversary", title: "Ryan & Lisa anniversary", kind: "anniversary", month: 4, day: 29, year: 2022, repeatsYearly: true, visibility: "both" },
  { seedKey: "papi-birthday", title: "Remembering Papi · birthday", kind: "birthday", month: 12, day: 17, year: 1963, repeatsYearly: true, visibility: "both", isInMemory: true },
  { seedKey: "papi-memorial", title: "Papi · in loving memory", kind: "memorial", month: 10, day: 28, year: 2026, repeatsYearly: false, visibility: "both", isInMemory: true },
  { seedKey: "mami-birthday", title: "Mami’s birthday", kind: "birthday", month: 9, day: 26, year: 1974, repeatsYearly: true, visibility: "both" },
  { seedKey: "rosel-birthday", title: "Rosel’s birthday", kind: "birthday", month: 7, day: 14, year: 2006, repeatsYearly: true, visibility: "both" },
  { seedKey: "papa-birthday", title: "Papa’s birthday", kind: "birthday", month: 8, day: 1, year: 1968, repeatsYearly: true, visibility: "both" },
  { seedKey: "mama-birthday", title: "Mama’s birthday", kind: "birthday", month: 12, day: 15, year: 1969, repeatsYearly: true, visibility: "both" },
  { seedKey: "cen2-birthday", title: "Cen2’s birthday", kind: "birthday", month: 11, day: 6, year: 2003, repeatsYearly: true, visibility: "both" },
  { seedKey: "gandhi-birthday", title: "Gandhi’s birthday", kind: "birthday", month: 1, day: 31, year: 1997, repeatsYearly: true, visibility: "both" },
];

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const dates = await prisma.importantDate.findMany({
    where: { OR: [{ visibility: "both" }, { visibility: session.loginId }] },
    orderBy: [{ month: "asc" }, { day: "asc" }, { title: "asc" }],
  });
  return NextResponse.json({ dates });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (session.isImpersonating) return NextResponse.json({ error: "read_only_preview" }, { status: 403 });
  const body = await request.json().catch(() => ({}));

  if (body.action === "add-starter-dates") {
    if (session.loginId !== "ryan") return NextResponse.json({ error: "forbidden" }, { status: 403 });
    const ryan = await prisma.user.findUnique({ where: { loginId: "ryan" }, select: { id: true } });
    if (!ryan) return NextResponse.json({ error: "ryan_not_found" }, { status: 404 });
    for (const date of STARTER_DATES) {
      await prisma.importantDate.upsert({
        where: { seedKey: date.seedKey },
        update: {},
        create: { ...date, createdById: ryan.id },
      });
    }
    return NextResponse.json({ ok: true, added: STARTER_DATES.length });
  }

  const data = parseDate(body);
  if (!data) return NextResponse.json({ error: "Check the name and date." }, { status: 400 });
  const date = await prisma.importantDate.create({ data: { ...data, createdById: session.actorUserId } });
  return NextResponse.json({ date });
}

function parseDate(body: Record<string, unknown>) {
  const title = String(body.title ?? "").trim();
  const kind = String(body.kind ?? "important");
  const month = Number(body.month), day = Number(body.day);
  const year = body.year === null || body.year === "" || body.year === undefined ? null : Number(body.year);
  const visibility = ["both", "ryan", "lisa"].includes(String(body.visibility)) ? String(body.visibility) : "both";
  const repeatsYearly = Boolean(body.repeatsYearly);
  const isInMemory = Boolean(body.isInMemory);
  const validDate = Number.isInteger(month) && Number.isInteger(day) && month >= 1 && month <= 12 && day >= 1 && day <= new Date(Date.UTC(2000, month, 0)).getUTCDate();
  if (!title || title.length > 120 || !["birthday", "anniversary", "memorial", "important"].includes(kind) || !validDate || (year !== null && (!Number.isInteger(year) || year < 1800 || year > 2200))) return null;
  return { title, kind, month, day, year, repeatsYearly, visibility, isInMemory, notes: String(body.notes ?? "").slice(0, 500) || null };
}
