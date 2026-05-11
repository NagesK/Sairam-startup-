import { prisma } from "@/lib/prisma";
import type { AppRole } from "@/lib/rbac";
import { isConnectivityError } from "@/lib/connectivity";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export type AuthContext = {
  userId: string;
  role: AppRole;
};

export type AuthContextResult = {
  auth: AuthContext | null;
  unavailable: boolean;
};

export async function getAuthContextResult(): Promise<AuthContextResult> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError) {
      if (isConnectivityError(userError)) {
        return { auth: null, unavailable: true };
      }
      return { auth: null, unavailable: false };
    }

    if (!user) {
      return { auth: null, unavailable: false };
    }

    let dbUser = await prisma.user.findUnique({ where: { id: user.id } });

    // If IDs drift (for example after re-seeding auth users), fall back to email.
    if (!dbUser && user.email) {
      const dbUserByEmail = await prisma.user.findUnique({ where: { email: user.email } });
      if (dbUserByEmail) {
        dbUser = await prisma.user.update({
          where: { email: user.email },
          data: { id: user.id },
        });
      }
    }

    if (!dbUser || !dbUser.isActive) {
      return { auth: null, unavailable: false };
    }

    return {
      auth: {
        userId: dbUser.id,
        role: dbUser.role as AppRole,
      },
      unavailable: false,
    };
  } catch (error) {
    if (isConnectivityError(error)) {
      return { auth: null, unavailable: true };
    }

    throw error;
  }
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const result = await getAuthContextResult();
  return result.auth;
}
