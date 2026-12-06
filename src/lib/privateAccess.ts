import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { grantPrivateAccess, hasPrivateAccess } from "@/lib/vaultAccess";

export async function unlockPrivateArea(userId: string, pin: string): Promise<"ok" | "setup" | "locked" | "incorrect"> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { vaultPinHash: true, vaultPinFailures: true, vaultLockedUntil: true } });
  if (!user?.vaultPinHash) return "setup";
  if (user.vaultLockedUntil && user.vaultLockedUntil > new Date()) return "locked";

  const valid = await bcrypt.compare(pin, user.vaultPinHash);
  if (!valid) {
    const failures = user.vaultPinFailures + 1;
    await prisma.user.update({
      where: { id: userId },
      data: { vaultPinFailures: failures, vaultLockedUntil: failures >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null },
    });
    return failures >= 5 ? "locked" : "incorrect";
  }

  await prisma.user.update({ where: { id: userId }, data: { vaultPinFailures: 0, vaultLockedUntil: null } });
  await grantPrivateAccess(userId);
  return "ok";
}

export async function canUsePrivateArea(userId: string) {
  return hasPrivateAccess(userId);
}
