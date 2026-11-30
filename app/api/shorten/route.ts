import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import { InvalidUrlError, normalizeUrl, shortUrl } from "@/lib/urls";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a valid link as JSON." }, { status: 400 });
  }

  try {
    const destination = normalizeUrl(
      body && typeof body === "object" && "url" in body ? body.url : undefined,
    );
    // Validate configuration before saving anything.
    shortUrl("0000000");
    const code = getStore().create(destination);
    return NextResponse.json({ shortUrl: shortUrl(code), destination }, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof InvalidUrlError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Unable to shorten link:", error);
    return NextResponse.json({ error: "We couldn’t shorten that link. Please try again." }, { status: 500 });
  }
}
