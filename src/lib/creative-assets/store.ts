import { neon } from "@neondatabase/serverless";
import type { Asset, AssetSource, StatusChange } from "./types";

export function assetSql() {
  if (!process.env.POSTGRES_URL) throw new Error("Database is not configured.");
  return neon(process.env.POSTGRES_URL);
}
export const assetColumns = `id, name, mime_type as "mimeType", source_id as "sourceId", folder_name as "folderName", brand, status, revision, unavailable, modified_time as "modifiedTime", resource_key as "resourceKey"`;
export async function getLibrary() {
  const sql = assetSql();
  const [assets, sources] = await Promise.all([
    sql.query(
      `select ${assetColumns} from creative_assets order by created_at desc, id`,
    ),
    sql`select id,name,brand,last_synced_at as "lastSyncedAt",last_error as "lastError" from creative_asset_sources order by created_at,id`,
  ]);
  return { assets: assets as Asset[], sources: sources as AssetSource[] };
}
// One statement: all expected revisions match or nothing changes.
export async function changeStatuses(changes: StatusChange[]) {
  const sql = assetSql();
  const rows = await sql`
    with requested as (
      select * from jsonb_to_recordset(${JSON.stringify(changes)}::jsonb)
        as x(id text, status text, revision integer)
    ), locked as materialized (
      select a.id,a.status,a.revision from creative_assets a
      join requested r on a.id=r.id order by a.id for update of a
    ), valid as (
      select count(*) = ${changes.length} and bool_and(l.revision=r.revision) as ok
      from locked l join requested r on l.id=r.id
    )
    update creative_assets a set status=r.status, revision=a.revision+1, updated_at=now()
    from requested r, valid v where a.id=r.id and v.ok and a.revision=r.revision
    returning a.id,a.status,a.revision
  `;
  if (rows.length !== changes.length) throw new AssetConflictError();
  return rows as { id: string; status: Asset["status"]; revision: number }[];
}
export class AssetConflictError extends Error {
  constructor() {
    super("An asset changed in another session. Refresh and try again.");
  }
}
