import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, toServerError } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { sendCredentialsEmail } from "@/lib/mailer";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

const createUserSchema = z.object({
  fullName: z.string().min(2).max(255),
  email: z.string().email(),
  role: z.enum(["ADMIN", "HOD"]),
  department: z.enum(["CSE", "ECE", "MECH", "CIVIL", "EEE", "IT", "AIDS", "CSBS", "EI", "MECHATRONICS", "CCE", "AIML", "CYBERSECURITY", "IOT", "EICE", "CSE_MTECH"]),
});

function generateTemporaryPassword(length = 12) {
  const charset = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$%!";
  let password = "";
  for (let i = 0; i < length; i += 1) {
    password += charset[Math.floor(Math.random() * charset.length)];
  }
  return password;
}

export async function GET() {
  const authResult = await requireAuth("ADMIN");
  if ("error" in authResult) return authResult.error;

  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, fullName: true, email: true, role: true, department: true, isActive: true, createdAt: true },
    });

    return NextResponse.json(users);
  } catch (error) {
    return toServerError(error);
  }
}

export async function POST(request: NextRequest) {
  const authResult = await requireAuth("ADMIN");
  if ("error" in authResult) return authResult.error;

  try {
    const json = await request.json();
    const parsed = createUserSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload", details: parsed.error.flatten() }, { status: 400 });
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const temporaryPassword = generateTemporaryPassword();
    const dbRole = parsed.data.role === "HOD" ? "MANAGER" : parsed.data.role;

    const supabaseAdmin = getSupabaseAdmin();
    const { data: createdAuthUser, error: authCreateError } = await supabaseAdmin.auth.admin.createUser({
      email: normalizedEmail,
      password: temporaryPassword,
      email_confirm: true,
      user_metadata: {
        full_name: parsed.data.fullName,
        must_change_password: true,
      },
    });

    if (authCreateError || !createdAuthUser.user) {
      return NextResponse.json(
        { error: authCreateError?.message ?? "Unable to create auth account" },
        { status: 400 },
      );
    }

    const user = await prisma.user.create({
      data: {
        id: createdAuthUser.user.id ?? randomUUID(),
        fullName: parsed.data.fullName,
        email: normalizedEmail,
        role: dbRole,
        department: parsed.data.department,
        isActive: true,
      },
    });

    const emailResult = await sendCredentialsEmail({
      to: normalizedEmail,
      fullName: parsed.data.fullName,
      roleLabel: parsed.data.role,
      temporaryPassword,
    });

    return NextResponse.json(
      {
        ...user,
        onboarding: {
          emailSent: emailResult.sent,
          message: emailResult.sent
            ? "Credentials email sent successfully."
            : `${emailResult.reason} Share this temporary password manually: ${temporaryPassword}`,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return toServerError(error);
  }
}

export async function DELETE(request: NextRequest) {
  const authResult = await requireAuth("ADMIN");
  if ("error" in authResult) return authResult.error;

  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("id");

    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const supabaseAdmin = getSupabaseAdmin();
    await supabaseAdmin.auth.admin.deleteUser(user.id).catch(() => null);

    await prisma.user.delete({ where: { id: userId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return toServerError(error);
  }
}
