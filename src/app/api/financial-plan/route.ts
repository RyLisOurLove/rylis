import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

const cashTypes = ["income", "expense", "saving"];
const owners = ["both", "ryan", "lisa"];
const assetKinds = ["cash", "investment", "property", "vehicle", "business", "receivable", "other"];
const taxKinds = ["PPh 21", "PPh 23/26", "PPh Final", "PPh 25", "PPh 29", "Annual SPT", "Other"];

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const [items, assets, debts, taxes, settings] = await Promise.all([
    prisma.fixedCashflowItem.findMany({ where: { active: true }, orderBy: [{ type: "asc" }, { createdAt: "asc" }] }),
    prisma.asset.findMany({ orderBy: [{ kind: "asc" }, { name: "asc" }] }),
    prisma.debt.findMany({ orderBy: { name: "asc" } }),
    prisma.taxObligation.findMany({ orderBy: [{ paid: "asc" }, { dueDate: "asc" }] }),
    prisma.financialSettings.findUnique({ where: { id: "household" } }),
  ]);
  return NextResponse.json({ items, assets, debts, taxes, tithePercent: settings?.tithePercent ?? 10 });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (session.isImpersonating) return NextResponse.json({ error: "read_only_preview" }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const name = String(body.name ?? "").trim();
  const amount = body.amount === "" || body.amount == null ? null : Number(body.amount);
  const owner = owners.includes(String(body.owner)) ? String(body.owner) : "both";

  if (body.type === "settings") {
    const percent = Number(body.tithePercent);
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) return NextResponse.json({ error: "Tithe percentage must be between 0 and 100." }, { status: 400 });
    const settings = await prisma.financialSettings.upsert({ where: { id: "household" }, update: { tithePercent: percent }, create: { id: "household", tithePercent: percent } });
    return NextResponse.json({ settings });
  }

  if (body.type === "cashflow") {
    const type = String(body.cashflowType ?? "");
    const category = String(body.category ?? "");
    if (!name || !Number.isSafeInteger(amount) || amount! <= 0 || !cashTypes.includes(type) || (type === "expense" && !["primary", "secondary"].includes(category))) return NextResponse.json({ error: "Add a name, positive whole-rupiah amount, and valid category." }, { status: 400 });
    const item = await prisma.fixedCashflowItem.create({ data: { name, type, category: category || (type === "income" ? "fixed" : "saving"), amount: amount!, owner, createdById: session.actorUserId } });
    return NextResponse.json({ item });
  }

  if (body.type === "asset") {
    const kind = String(body.kind ?? "other");
    if (!name || !Number.isSafeInteger(amount) || amount! < 0 || !assetKinds.includes(kind)) return NextResponse.json({ error: "Add an asset name, valid category, and non-negative value." }, { status: 400 });
    const costBasis = body.costBasis === "" || body.costBasis == null ? null : Number(body.costBasis);
    const acquiredAt = body.acquiredAt ? new Date(String(body.acquiredAt)) : null;
    if (costBasis !== null && (!Number.isSafeInteger(costBasis) || costBasis < 0) || acquiredAt && !Number.isFinite(acquiredAt.getTime())) return NextResponse.json({ error: "Check the acquisition date and original value." }, { status: 400 });
    const asset = await prisma.asset.create({ data: { name, kind, value: amount!, owner, costBasis, acquiredAt, note: String(body.note ?? "").slice(0, 500) || null } });
    return NextResponse.json({ asset });
  }

  if (body.type === "debt") {
    const kind = String(body.kind ?? "other");
    if (!name || !Number.isSafeInteger(amount) || amount! < 0 || !["credit_card", "personal_loan", "mortgage", "business_loan", "other"].includes(kind)) return NextResponse.json({ error: "Add a debt name, valid type, and non-negative balance." }, { status: 400 });
    const debt = await prisma.debt.create({ data: { name, kind, balance: amount!, owner, note: String(body.note ?? "").slice(0, 500) || null, createdById: session.actorUserId } });
    return NextResponse.json({ debt });
  }

  if (body.type === "tax") {
    const kind = String(body.kind ?? "Other");
    const dueDate = new Date(String(body.dueDate ?? ""));
    const taxYear = body.taxYear === "" || body.taxYear == null ? null : Number(body.taxYear);
    if (!name || !taxKinds.includes(kind) || !Number.isFinite(dueDate.getTime()) || (amount !== null && (!Number.isSafeInteger(amount) || amount < 0)) || (taxYear !== null && (!Number.isInteger(taxYear) || taxYear < 1900 || taxYear > 2200))) return NextResponse.json({ error: "Check the tax name, type, due date, and amount." }, { status: 400 });
    const tax = await prisma.taxObligation.create({ data: { title: name, kind, taxpayer: owner, taxYear, dueDate, amount, notes: String(body.notes ?? "").slice(0, 1000) || null, createdById: session.actorUserId } });
    return NextResponse.json({ tax });
  }

  return NextResponse.json({ error: "Unknown financial item type." }, { status: 400 });
}
