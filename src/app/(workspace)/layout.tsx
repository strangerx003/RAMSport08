import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySessionToken } from "@/server/session";
import { findUserByAccountId } from "@/server/users";
import { ResizableTables } from "@/components/ui/resizable-tables";

export default async function WorkspaceLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);
  if (!session) redirect("/login");

  const user = await findUserByAccountId(session.accountId);
  if (!user?.active) redirect("/login");
  return <><ResizableTables/>{children}</>;
}
