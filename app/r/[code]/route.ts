import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const destination = getStore().find(code);
  // Route handlers return responses directly; notFound() here would have an empty body.
  if (!destination) return new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Link not found — Tuck</title>
<style>
  *{box-sizing:border-box}body{margin:0;background:#fafbf9;color:#282d2b;font:16px Arial,Helvetica,sans-serif}
  header{padding:32px clamp(24px,6vw,64px)}header a{font-size:30px;font-weight:700;letter-spacing:-1px;text-decoration:none;color:#282d2b}
  header span{color:#d64e3f}main{max-width:640px;margin:80px auto;padding:24px;text-align:center}
  .label{font-size:13px;letter-spacing:1.5px;color:#8b6157}h1{font-size:clamp(40px,8vw,60px);letter-spacing:-2px;margin:24px 0}
  p{line-height:1.7;color:#747875}.home{display:inline-block;margin-top:16px;padding:16px 24px;background:#d64e3f;color:white;border-radius:9px;text-decoration:none;font-weight:600}
  a:focus-visible{outline:3px solid #d64e3f;outline-offset:5px}
</style></head><body><header><a href="/" aria-label="Tuck home">tuck<span>.</span></a></header>
<main><p class="label">404 · LINK NOT FOUND</p><h1>A little lost?</h1>
<p>We couldn’t find that link. Check the address or tuck a new one.</p><a class="home" href="/">Back to Tuck</a></main>
</body></html>`, {
    status: 404,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
  return NextResponse.redirect(destination, {
    status: 307,
    headers: { "Cache-Control": "no-store" },
  });
}
