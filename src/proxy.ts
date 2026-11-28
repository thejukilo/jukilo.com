import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isLang, LANG_COOKIE, langFromHeader, type Lang } from "@/lib/i18n";

const DRAW_HOST = "draw.jukilo.com";

function pickLang(request: NextRequest): Lang {
  const saved = request.cookies.get(LANG_COOKIE)?.value;
  if (isLang(saved)) return saved;
  return langFromHeader(request.headers.get("accept-language")) ?? "en";
}

/**
 * Every page lives under /[lang]/…, but visitors never see that prefix: the
 * language comes from their choice (cookie) or their phone's settings, so a
 * shared link works for everyone. /nl/… and /en/… links set the language.
 * Also keeps the organiser's Supabase session fresh on name draw pages.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = request.headers.get("host")?.split(":")[0];

  // Per-deployment *.vercel.app addresses ask visitors to log in to Vercel.
  // Send anyone who lands on one to the public production address instead.
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (
    process.env.VERCEL_ENV === "production" &&
    production &&
    host?.endsWith(".vercel.app") &&
    host !== production
  ) {
    return NextResponse.redirect(new URL(`${pathname}${search}`, `https://${production}`), 308);
  }

  const prefixed = pathname.match(/^\/(en|nl)(\/.*)?$/);
  if (prefixed) {
    const url = request.nextUrl.clone();
    url.pathname = prefixed[2] ?? "/";
    const res = NextResponse.redirect(url);
    res.cookies.set(LANG_COOKIE, prefixed[1], { path: "/", maxAge: 31536000, sameSite: "lax" });
    return res;
  }

  const lang = pickLang(request);
  const path = host === DRAW_HOST && pathname === "/" ? "/draw" : pathname;
  const target = new URL(`/${lang}${path === "/" ? "" : path}${search}`, request.url);

  const forward = new Headers(request.headers);
  forward.set("x-lang", lang);
  const rewrite = () => NextResponse.rewrite(target, { request: { headers: forward } });
  let response = rewrite();

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || !path.startsWith("/draw")) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        forward.set("cookie", request.cookies.toString());
        response = rewrite();
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export const config = {
  // Everything except Next.js internals and files such as favicon.ico.
  matcher: ["/((?!_next/|.*\\.[a-zA-Z0-9]+$).*)"],
};
