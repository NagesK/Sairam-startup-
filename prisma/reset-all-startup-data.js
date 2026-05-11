const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const deletedStartups = await prisma.startup.deleteMany({});
  console.log(`Deleted ${deletedStartups.count} startup records.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
