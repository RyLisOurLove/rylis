import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import Sidebar from "./Sidebar";
import MobileNav from "./MobileNav";
import ViewAsBanner from "./ViewAsBanner";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  const user = { name: session.name, emoji: session.emoji, loginId: session.loginId };

  return (
    <div className="flex min-h-screen md:h-screen md:overflow-hidden">
      <Sidebar user={user} />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <MobileNav user={user} />
        <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-24 pt-4 md:px-8 md:pb-8 md:pt-6">
          {session.isImpersonating && <ViewAsBanner />}
          {children}
        </main>
      </div>
    </div>
  );
}
