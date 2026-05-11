import { DashboardShell } from "@/components/layout/DashboardShell";
import { ExportProvider } from "@/lib/exportContext";
import { getAuthContext } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const auth = await getAuthContext();

  return (
    <ExportProvider>
      <DashboardShell role={auth?.role ?? null}>{children}</DashboardShell>
    </ExportProvider>
  );
}
