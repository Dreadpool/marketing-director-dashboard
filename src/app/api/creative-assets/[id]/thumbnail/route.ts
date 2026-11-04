import { NextRequest, NextResponse } from "next/server";
import { assetSql } from "@/lib/creative-assets/store";
import { createDriveReader } from "@/lib/creative-assets/drive";
export const dynamic = "force-dynamic";
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const sql = assetSql();
    const rows =
      await sql`select resource_key from creative_assets where id=${id} and unavailable=false`;
    if (!rows.length) return new NextResponse(null, { status: 404 });
    const file = await (
      await createDriveReader()
    ).get(id, rows[0].resource_key);
    if (!file.thumbnailLink) return new NextResponse(null, { status: 404 });
    const url = new URL(file.thumbnailLink);
    if (
      url.protocol !== "https:" ||
      !(
        url.hostname.endsWith(".googleusercontent.com") ||
        url.hostname.endsWith(".google.com")
      )
    )
      return new NextResponse(null, { status: 502 });
    const response = await fetch(url, {
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    if (
      !response.ok ||
      !response.headers.get("content-type")?.startsWith("image/")
    )
      return new NextResponse(null, { status: 502 });
    return new NextResponse(response.body, {
      headers: {
        "Content-Type": response.headers.get("content-type")!,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse(null, { status: 502 });
  }
}
