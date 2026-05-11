import { NextRequest, NextResponse } from "next/server";
import { requireAuth, toServerError } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { sendCredentialsEmail } from "@/lib/mailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function generateTemporaryPassword(length = 12) {
  const charset = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$%!";
  let password = "";
  for (let i = 0; i < length; i += 1) {
    password += charset[Math.floor(Math.random() * charset.length)];
  }
  return password;
}

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_: NextRequest, context: RouteContext) {
  const authResult = await requireAuth("ADMIN");
  if ("error" in authResult) return authResult.error;

  try {
    const { id } = await context.params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, fullName: true, role: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const temporaryPassword = generateTemporaryPassword();

    const supabaseAdmin = getSupabaseAdmin();
    const { error: authUpdateError } = await supabaseAdmin.auth.admin.updateUserById(user.id, {
      password: temporaryPassword,
      user_metadata: {
        full_name: user.fullName,
        must_change_password: true,
      },
    });

    if (authUpdateError) {
      return NextResponse.json({ error: authUpdateError.message }, { status: 400 });
    }

    const emailResult = await sendCredentialsEmail({
      to: user.email,
      fullName: user.fullName,
      roleLabel: user.role === "MANAGER" ? "HOD" : "ADMIN",
      temporaryPassword,
    });

    return NextResponse.json({
      success: true,
      onboarding: {
        emailSent: emailResult.sent,
        message: emailResult.sent
          ? "Credentials email sent successfully."
          : `${emailResult.reason} Share this temporary password manually: ${temporaryPassword}`,
      },
    });
  } catch (error) {
    return toServerError(error);
  }
}
