import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (session.isImpersonating) return NextResponse.json({ error: "read_only_preview" }, { status: 403 });
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const amount = Number(body.amount);
  if (!Number.isSafeInteger(amount) || amount < 0) return NextResponse.json({ error: "Amount must be a non-negative whole number." }, { status: 400 });
  const type = String(body.type ?? "");
  if (type === "cashflow") {
    const item = await prisma.fixedCashflowItem.findUnique({ where: { id } });
    if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
    const name = String(body.name ?? "").trim();
    if (!name || name.length > 120) return NextResponse.json({ error: "Add a short name." }, { status: 400 });
    const updated = await prisma.fixedCashflowItem.update({ where: { id }, data: { name, amount, category: item.type === "expense" && ["primary", "secondary"].includes(String(body.category)) ? String(body.category) : item.category, owner: ["both", "ryan", "lisa"].includes(String(body.owner)) ? String(body.owner) : item.owner } });
    return NextResponse.json({ item: updated });
  }
  if (type === "asset") {
    const kind = String(body.kind ?? "other");
    if (!nameValid(body.name) || !["cash", "investment", "property", "vehicle", "business", "receivable", "other"].includes(kind)) return NextResponse.json({ error: "Check the asset name and category." }, { status: 400 });
    const costBasis = body.costBasis === "" || body.costBasis == null ? null : Number(body.costBasis);
    const acquiredAt = body.acquiredAt ? new Date(String(body.acquiredAt)) : null;
    const owner = ["both", "ryan", "lisa"].includes(String(body.owner)) ? String(body.owner) : "both";
    if (costBasis !== null && (!Number.isSafeInteger(costBasis) || costBasis < 0) || acquiredAt && !Number.isFinite(acquiredAt.getTime())) return NextResponse.json({ error: "Check the acquisition date and original value." }, { status: 400 });
    const asset = await prisma.asset.update({ where: { id }, data: { name: String(body.name).trim(), kind, value: amount, owner, costBasis, acquiredAt, note: String(body.note ?? "").slice(0,500) || null } });
    return NextResponse.json({ asset });
  }
  if (type === "debt") {
    const debt = await prisma.debt.findUnique({ where: { id } });
    if (!debt) return NextResponse.json({ error: "not_found" }, { status: 404 });
    const updated = await prisma.debt.update({ where: { id }, data: { balance: amount, note: String(body.note ?? "").slice(0,500) || null } });
    return NextResponse.json({ debt: updated });
  }
  if (type === "tax") {
    const tax = await prisma.taxObligation.findUnique({ where: { id } });
    if (!tax) return NextResponse.json({ error: "not_found" }, { status: 404 });
    const updated = await prisma.taxObligation.update({ where: { id }, data: { paid: Boolean(body.paid), amount: body.amount === "" || body.amount == null ? null : amount } });
    return NextResponse.json({ tax: updated });
  }
  return NextResponse.json({ error: "Unknown item type." }, { status: 400 });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (session.isImpersonating) return NextResponse.json({ error: "read_only_preview" }, { status: 403 });
  const { id } = await context.params;
  const type = new URL(request.url).searchParams.get("type");
  if (type === "cashflow") await prisma.fixedCashflowItem.delete({ where: { id } });
  else if (type === "asset") await prisma.asset.delete({ where: { id } });
  else if (type === "debt") await prisma.debt.delete({ where: { id } });
  else if (type === "tax") await prisma.taxObligation.delete({ where: { id } });
  else return NextResponse.json({ error: "Unknown item type." }, { status: 400 });
  return NextResponse.json({ ok: true });
}

function nameValid(value: unknown) { const name = String(value ?? "").trim(); return name.length > 0 && name.length <= 120; }
