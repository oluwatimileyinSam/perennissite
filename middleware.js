import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

// perennisfons.com (the holding company) shows the company page;
// predict.perennisfons.com is the members site. Both run from this app.
const COMPANY_HOSTS = new Set(["perennisfons.com", "www.perennisfons.com"]);

export async function middleware(request) {
  const host = (request.headers.get("host") || "").split(":")[0].toLowerCase();
  if (COMPANY_HOSTS.has(host) && request.nextUrl.pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/company";
    return NextResponse.rewrite(url);
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );
  // Refreshes the sign-in session cookie when it is close to expiring.
  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|ico|webp)$).*)"],
};
