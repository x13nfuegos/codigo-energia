import { createHash } from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|preview|curl|wget|python|node-fetch|axios|headless|lighthouse|monitor/i;
const DAY_MS = 24 * 3600000;
const MAX_SEEN = 20000;

/** visitante + nota ya contados. En memoria: complementa al registro del navegador (una instancia nueva empieza de cero). */
const seen = new Map<string, number>();

/** Suma una lectura. La manda ViewBeacon después de unos segundos con la nota a la vista. */
export async function POST(req: NextRequest) {
  const done = () => new NextResponse(null, { status: 204 });
  const ua = req.headers.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return done();
  // solo desde el propio sitio
  let sameOrigin = false;
  try {
    sameOrigin = new URL(req.headers.get("origin") ?? "").host === req.headers.get("host");
  } catch {
    /* sin Origin válido */
  }
  if (!sameOrigin) return done();
  // las visitas del equipo (con sesión del back office) no cuentan
  if (await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) return done();

  const id = (await req.json().catch(() => null))?.id;
  if (typeof id !== "string" || !/^[\w-]{1,64}$/.test(id)) return done();

  // la IP no se guarda tal cual
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
  const key = createHash("sha256").update(`${ip}|${ua}|${id}`).digest("hex").slice(0, 24);
  const now = Date.now();
  if (now - (seen.get(key) ?? 0) < DAY_MS) return done();
  if (seen.size >= MAX_SEEN) seen.clear();
  seen.set(key, now);

  const store = await getStore();
  const a = await store.get("articles", id);
  if (a?.status === "published") await store.incrementViews(id);
  return done();
}
