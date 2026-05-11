import { randomUUID } from "node:crypto";
import { PrismaClient, UserRole } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const prisma = new PrismaClient();

// Initialize Supabase admin client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error("Missing Supabase environment variables");
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

async function main() {
  const adminEmail = "admin@startuptracker.local";
  const adminPassword = "admin123";

  // Step 1: Create or get the user in Supabase Auth
  let authUserId;

  // Try to create the user in Supabase Auth
  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email: adminEmail,
    password: adminPassword,
    email_confirm: true,
  });

  if (authError) {
    // User might already exist, try to get the user
    console.log("Auth user might already exist, attempting to fetch...");
    const { data: { users }, error: listError } = await supabaseAdmin.auth.admin.listUsers();

    if (listError) {
      console.error("Failed to list users:", listError);
      throw listError;
    }

    const existingUser = users.find(u => u.email === adminEmail);
    if (existingUser) {
      authUserId = existingUser.id;
      console.log("Found existing auth user:", authUserId);

      // Update password for existing user
      await supabaseAdmin.auth.admin.updateUserById(authUserId, {
        password: adminPassword,
      });
      console.log("Updated password for existing user");
    } else {
      throw new Error("Failed to create or find auth user");
    }
  } else {
    authUserId = authData.user.id;
    console.log("Created new auth user:", authUserId);
  }

  // Step 2: Create/update the user in the database
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      id: authUserId,
      fullName: "System Admin",
      role: UserRole.ADMIN,
      isActive: true,
    },
    create: {
      id: authUserId,
      fullName: "System Admin",
      email: adminEmail,
      role: UserRole.ADMIN,
      isActive: true,
    },
  });

  console.log("\n✅ Seed completed successfully!");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("📧 Email:    admin@startuptracker.local");
  console.log("🔑 Password: admin123");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("\nAdmin user created with ADMIN role.");
  console.log("No dummy startup data added.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
