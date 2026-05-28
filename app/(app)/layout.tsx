import { auth } from "@/app/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AppSidebar } from "@/app/ui/app-sidebar";
import { UserMenu } from "@/app/ui/user-menu";
import { db } from "@/app/lib/db";
import { userPermissions } from "@/src/db/schema";
import { eq, and } from "drizzle-orm";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  // Seed admin: grant admin permission if email matches
  const seedEmail = process.env.SEED_ADMIN_EMAIL;
  if (seedEmail && session.user.email === seedEmail) {
    const existing = await db
      .select()
      .from(userPermissions)
      .where(
        and(
          eq(userPermissions.userId, session.user.id),
          eq(userPermissions.permission, "admin"),
        ),
      )
      .limit(1);

    if (existing.length === 0) {
      await db.insert(userPermissions).values({
        id: crypto.randomUUID(),
        userId: session.user.id,
        permission: "admin",
      });
    }
  }

  const permissions = await db
    .select({ permission: userPermissions.permission })
    .from(userPermissions)
    .where(eq(userPermissions.userId, session.user.id));

  const isAdmin = permissions.some((p) => p.permission === "admin");

  return (
    <div className="flex h-screen overflow-hidden">
      <AppSidebar isAdmin={isAdmin} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 items-center justify-between border-b border-zinc-200 bg-white px-6 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
              TaskBell
            </h2>
          </div>
          <UserMenu user={session.user} />
        </header>
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
