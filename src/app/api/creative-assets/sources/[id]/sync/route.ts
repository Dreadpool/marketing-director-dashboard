import { NextRequest, NextResponse } from "next/server";
import { syncSource } from "@/lib/creative-assets/sync";
export const maxDuration = 240;
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    return NextResponse.json(await syncSource(id));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Update failed." },
      { status: 503 },
    );
  }
}
