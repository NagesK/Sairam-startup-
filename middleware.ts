import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isConnectivityError } from "@/lib/connectivity";

const PUBLIC_PATHS = ["/login", "/_next", "/favicon.ico"];
const FORCE_CHANGE_PASSWORD_ALLOWED_PATHS = ["/change-password", "/api/auth/change-password", "/api/auth/logout", "/api/auth/login"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public paths
  if (PUBLIC_PATHS.some((path) => pathname.startsWith(path))) {
    return NextResponse.next();
  }

  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  // Refresh session if expired
  let user: { user_metadata?: Record<string, unknown> } | null = null;
  try {
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    user = authUser;
  } catch (error) {
    if (isConnectivityError(error)) {
      response.headers.set("x-auth-unavailable", "1");
      return response;
    }
    throw error;
  }

  // Redirect to login if no user and not an API route
  if (!user && !pathname.startsWith("/api")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const mustChangePassword = Boolean(user?.user_metadata?.must_change_password);
  const allowDuringForcedPasswordChange = FORCE_CHANGE_PASSWORD_ALLOWED_PATHS.some((path) => pathname.startsWith(path));
  if (user && mustChangePassword && !allowDuringForcedPasswordChange && !pathname.startsWith("/api")) {
    return NextResponse.redirect(new URL("/change-password", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.png$).*)"],
};
