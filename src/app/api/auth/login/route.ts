import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { prisma } from "@/lib/prisma";
import { UserRole } from "@prisma/client";

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error("Login error:", error);
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (!data.user || !data.session) {
      return NextResponse.json(
        { error: "Login failed" },
        { status: 401 }
      );
    }

    if (!data.user.email) {
      return NextResponse.json(
        { error: "Authenticated user has no email" },
        { status: 400 }
      );
    }

    const normalizedEmail = data.user.email.toLowerCase();
    const isDefaultAdmin = normalizedEmail === "admin@startuptracker.local";

    // Keep app user table aligned with Supabase auth users.
    await prisma.user.upsert({
      where: { email: normalizedEmail },
      update: {
        id: data.user.id,
        isActive: true,
      },
      create: {
        id: data.user.id,
        fullName: (data.user.user_metadata?.full_name as string | undefined) || "System User",
        email: normalizedEmail,
        role: isDefaultAdmin ? UserRole.ADMIN : UserRole.MANAGER,
        isActive: true,
      },
    });

    // The session is automatically set in cookies by the Supabase client
    return NextResponse.json({
      success: true,
      user: {
        id: data.user.id,
        email: data.user.email,
      },
      mustChangePassword: Boolean(data.user.user_metadata?.must_change_password),
    });
  } catch (error) {
    console.error("Login exception:", error);
    return NextResponse.json(
      { error: "An error occurred during login" },
      { status: 500 }
    );
  }
}
