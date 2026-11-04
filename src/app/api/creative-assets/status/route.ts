import { NextRequest, NextResponse } from "next/server";
import {
  AssetConflictError,
  changeStatuses,
} from "@/lib/creative-assets/store";
import { assetStatuses, type StatusChange } from "@/lib/creative-assets/types";
export async function PATCH(req: NextRequest) {
  try {
    const { changes } = await req.json();
    if (
      !Array.isArray(changes) ||
      !changes.length ||
      changes.length > 1000 ||
      new Set(changes.map((c) => c?.id)).size !== changes.length ||
      changes.some(
        (c) =>
          !c ||
          typeof c.id !== "string" ||
          c.id.length > 200 ||
          !assetStatuses.includes(c.status) ||
          !Number.isInteger(c.revision) ||
          c.revision < 0,
      )
    )
      return NextResponse.json(
        { error: "Invalid asset status change." },
        { status: 400 },
      );
    return NextResponse.json({
      assets: await changeStatuses(changes as StatusChange[]),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof AssetConflictError
            ? error.message
            : "Could not save the status change.",
      },
      { status: error instanceof AssetConflictError ? 409 : 503 },
    );
  }
}
