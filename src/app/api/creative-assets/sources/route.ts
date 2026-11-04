import { NextRequest, NextResponse } from "next/server";
import { assetSql } from "@/lib/creative-assets/store";
import {
  createDriveReader,
  parseFolder,
  folderMime,
} from "@/lib/creative-assets/drive";
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (
      typeof body.url !== "string" ||
      body.url.length > 2000 ||
      !["SLE", "NWL"].includes(body.brand)
    )
      return NextResponse.json(
        { error: "Provide a Drive folder link and brand." },
        { status: 400 },
      );
    const folder = parseFolder(body.url);
    const reader = await createDriveReader();
    const file = await reader.get(folder.id, folder.resourceKey);
    if (file.trashed || file.mimeType !== folderMime)
      return NextResponse.json(
        { error: "Choose an original Drive folder, not a file or shortcut." },
        { status: 400 },
      );
    const sql = assetSql();
    await sql`insert into creative_asset_sources(id,name,brand,resource_key) values(${folder.id},${file.name || "Drive folder"},${body.brand},${file.resourceKey || folder.resourceKey}) on conflict(id) do nothing`;
    return NextResponse.json({ id: folder.id });
  } catch {
    return NextResponse.json(
      {
        error:
          "Could not connect this folder. Check the link and the connected SLE account’s access.",
      },
      { status: 400 },
    );
  }
}
