import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Delete all startups with names starting with "Sample Startup"
  const deleted = await prisma.startup.deleteMany({
    where: {
      incubateeName: {
        startsWith: "Sample Startup",
      },
    },
  });

  console.log(`Deleted ${deleted.count} dummy startup records.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
