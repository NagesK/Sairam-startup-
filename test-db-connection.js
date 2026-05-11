#!/usr/bin/env node

/**
 * Test database connection to diagnose connection issues
 */

const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient({
  log: ["query", "info", "warn", "error"],
});

async function testConnection() {
  try {
    console.log("🔍 Testing database connection...");
    console.log("DATABASE_URL:", process.env.DATABASE_URL ? "✓ Set" : "✗ Not set");
    console.log("DIRECT_URL:", process.env.DIRECT_URL ? "✓ Set" : "✗ Not set");

    console.log("\n📡 Attempting to connect to database...");
    const result = await prisma.$queryRaw`SELECT NOW()`;
    console.log("✅ Database connection successful!");
    console.log("Current timestamp:", result);

    // Count startups
    const count = await prisma.startup.count();
    console.log(`📊 Total startups in database: ${count}`);

    console.log("\n✨ All tests passed!");
    process.exit(0);
  } catch (error) {
    console.error("\n❌ Database connection failed!");
    console.error("Error type:", error.constructor.name);
    console.error("Error code:", error.code);
    console.error("Error message:", error.message);
    
    if (error.meta) {
      console.error("Error details:", JSON.stringify(error.meta, null, 2));
    }

    // Additional diagnostics
    console.log("\n🔧 Diagnostic info:");
    console.log("NODE_ENV:", process.env.NODE_ENV);
    console.log("Platform:", process.platform);
    
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

testConnection();
