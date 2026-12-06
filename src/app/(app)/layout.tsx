import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import Sidebar from "./Sidebar";
import MobileNav from "./MobileNav";
import ViewAsBanner from "./ViewAsBanner";
import { prisma } from "@/lib/prisma";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  const actor = session.isImpersonating
    ? await prisma.user.findUnique({ where: { id: session.actorUserId }, select: { name: true, emoji: true, loginId: true } })
    : session;
  const accountUser = actor ?? session;
  const user = { name: accountUser.name, emoji: accountUser.emoji, loginId: accountUser.loginId };
  const viewAsProps = { viewingAs: session.isImpersonating, viewingName: session.name };

  return (
    <div className="flex min-h-screen md:h-screen md:overflow-hidden">
      <Sidebar user={user} {...viewAsProps} />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <MobileNav user={user} {...viewAsProps} />
        <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-24 pt-4 md:px-8 md:pb-8 md:pt-6">
          {session.isImpersonating && <ViewAsBanner />}
          {children}
        </main>
      </div>
    </div>
  );
}
