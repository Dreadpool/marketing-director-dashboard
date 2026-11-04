import { NextResponse } from "next/server";
import { getLibrary } from "@/lib/creative-assets/store";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return NextResponse.json(await getLibrary(), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "The asset library could not be loaded." },
      { status: 503 },
    );
  }
}
