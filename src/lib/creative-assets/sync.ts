import { randomUUID } from "node:crypto";
import { assetSql } from "./store";
import {
  createDriveReader,
  driveCode,
  folderMime,
  isMedia,
  walkFolder,
  type DriveFile,
} from "./drive";
export async function syncSource(id: string) {
  const sql = assetSql(),
    token = randomUUID(),
    deadline = Date.now() + 200000;
  const locked =
    await sql`update creative_asset_sources set lock_token=${token},locked_until=now()+interval '4 minutes' where id=${id} and (locked_until is null or locked_until<now()) returning *`;
  if (!locked.length)
    throw new Error(
      "This folder is already updating, or was removed. Try again shortly.",
    );
  const source = locked[0];
  let imported = 0,
    checked = 0;
  const seen = new Set<string>();
  try {
    const reader = await createDriveReader();
    const root = await reader.get(id, source.resource_key);
    if (root.trashed || root.mimeType !== folderMime)
      throw new Error(
        "The source folder is no longer available. Existing assets and decisions are retained.",
      );
    await sql`update creative_asset_sources set name=${root.name || source.name} where id=${id}`;
    async function upsert(files: DriveFile[], folderName: string) {
      const unique = files.filter((f) => f.id && !seen.has(f.id));
      unique.forEach((f) => seen.add(f.id!));
      if (!unique.length) return;
      const data = unique.map((f) => ({
        id: f.id,
        name: f.name || "Untitled",
        mime_type: f.mimeType,
        modified_time: f.modifiedTime || null,
        resource_key: f.resourceKey || null,
      }));
      const result =
        await sql`insert into creative_assets(id,name,mime_type,source_id,folder_name,brand,modified_time,resource_key)
    select x.id,x.name,x.mime_type,${id},${folderName},${source.brand},x.modified_time,x.resource_key from jsonb_to_recordset(${JSON.stringify(data)}::jsonb) as x(id text,name text,mime_type text,modified_time timestamptz,resource_key text)
    on conflict(id) do update set name=excluded.name,mime_type=excluded.mime_type,folder_name=excluded.folder_name,modified_time=excluded.modified_time,resource_key=excluded.resource_key,unavailable=false,updated_at=now()
    returning (xmax=0) as inserted`;
      imported += result.filter((r) => r.inserted).length;
      checked += unique.length;
    }
    await walkFolder(reader, root, upsert, deadline);
    // A move outside a watched root must not orphan the stored decision.
    const existing =
      await sql`select id,resource_key,folder_name from creative_assets where source_id=${id}`;
    const missing = existing.filter((a) => !seen.has(a.id));
    for (let index = 0; index < missing.length; index += 5) {
      if (Date.now() > deadline)
        throw new Error(
          "Update took too long. Imported assets are safe; click Update to retry.",
        );
      const results = await Promise.allSettled(
        missing.slice(index, index + 5).map(async (a) => {
          let file: DriveFile;
          try {
            file = await reader.get(a.id, a.resource_key);
          } catch (error) {
            if (driveCode(error) !== 404) throw error;
            await sql`update creative_assets set unavailable=true,updated_at=now() where id=${a.id}`;
            checked++;
            return;
          }
          if (file.trashed || !isMedia(file)) {
            await sql`update creative_assets set unavailable=true,updated_at=now() where id=${a.id}`;
            checked++;
            return;
          }
          let folderName = a.folder_name;
          if (file.parents?.[0]) {
            try {
              folderName =
                (await reader.get(file.parents[0])).name || folderName;
            } catch {
              /* File remains accessible even if its parent is not. */
            }
          }
          await upsert([file], folderName);
        }),
      );
      if (results.some((r) => r.status === "rejected"))
        throw new Error(
          "Some originals could not be checked. Your statuses are safe; please retry.",
        );
    }
    await sql`update creative_asset_sources set last_synced_at=now(),last_error=null where id=${id} and lock_token=${token}`;
    return { imported, checked };
  } catch (error) {
    const code = driveCode(error);
    const message =
      code === 401
        ? "Google Drive needs to be reconnected."
        : code === 403
          ? "Google denied this request. Check folder access and retry."
          : error instanceof Error && !code
            ? error.message
            : "Google Drive could not finish the update. Please retry.";
    await sql`update creative_asset_sources set last_error=${message} where id=${id} and lock_token=${token}`;
    throw new Error(message);
  } finally {
    await sql`update creative_asset_sources set lock_token=null,locked_until=null where id=${id} and lock_token=${token}`;
  }
}
