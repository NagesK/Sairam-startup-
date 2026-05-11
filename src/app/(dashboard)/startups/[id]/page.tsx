import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { StartupDetail } from "@/components/startups/StartupDetail";
import { DocumentUpload } from "@/components/startups/DocumentUpload";

export default async function StartupDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const startup = await prisma.startup.findFirst({
    where: { id, deletedAt: null },
    include: {
      documents: {
        select: {
          id: true,
          docType: true,
          fileName: true,
        },
      },
    },
  });

  if (!startup) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <StartupDetail startup={startup} />
      <DocumentUpload startupId={startup.id} />
    </div>
  );
}
