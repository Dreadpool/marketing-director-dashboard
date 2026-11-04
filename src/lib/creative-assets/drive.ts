import { OAuth2Client } from "google-auth-library";
import { drive } from "googleapis/build/src/apis/drive";

export interface DriveFile {
  id?: string | null;
  name?: string | null;
  mimeType?: string | null;
  modifiedTime?: string | null;
  resourceKey?: string | null;
  parents?: string[] | null;
  trashed?: boolean | null;
  thumbnailLink?: string | null;
}
export interface DriveReader {
  get(id: string, resourceKey?: string | null): Promise<DriveFile>;
  list(
    parent: string,
    pageToken?: string,
    resourceKey?: string | null,
  ): Promise<{
    files: DriveFile[];
    nextPageToken?: string | null;
    incompleteSearch?: boolean | null;
  }>;
}
const fields =
  "id,name,mimeType,modifiedTime,resourceKey,parents,trashed,thumbnailLink";
export const folderMime = "application/vnd.google-apps.folder";
export function isMedia(file: DriveFile) {
  return !!file.mimeType && /^(image|video)\//.test(file.mimeType);
}
export function parseFolder(value: string) {
  const direct = /^[a-zA-Z0-9_-]{10,}$/.test(value);
  if (direct) return { id: value, resourceKey: null };
  try {
    const url = new URL(value);
    if (url.hostname !== "drive.google.com") throw new Error();
    const id = url.pathname.match(/\/folders\/([a-zA-Z0-9_-]+)/)?.[1];
    if (!id) throw new Error();
    return { id, resourceKey: url.searchParams.get("resourcekey") };
  } catch {
    throw new Error("Paste a Google Drive folder link.");
  }
}
export function driveCode(error: unknown) {
  return Number(
    (error as { response?: { status?: number }; code?: number })?.response
      ?.status || (error as { code?: number })?.code,
  );
}
let sharedReader: DriveReader | undefined;
export async function createDriveReader(): Promise<DriveReader> {
  if (sharedReader) return sharedReader;
  const json = process.env.GOOGLE_DRIVE_CREDENTIALS_JSON;
  if (!json)
    throw new Error("The read-only Google Drive connection is not configured.");
  const credentials = JSON.parse(json);
  const auth = new OAuth2Client(
    credentials.client_id,
    credentials.client_secret,
  );
  auth.setCredentials({ refresh_token: credentials.refresh_token });
  const client = drive({ version: "v3", auth });
  const options = (id: string, key?: string | null) => ({
    timeout: 20000,
    headers: new Headers(
      key ? { "X-Goog-Drive-Resource-Keys": `${id}/${key}` } : {},
    ),
  });
  sharedReader = {
    async get(id, key) {
      return (
        await client.files.get(
          { fileId: id, fields, supportsAllDrives: true },
          options(id, key),
        )
      ).data;
    },
    async list(parent, pageToken, key) {
      const { data } = await client.files.list(
        {
          q: `'${parent.replace(/'/g, "\\'")}' in parents and trashed = false`,
          pageSize: 1000,
          pageToken,
          fields: `nextPageToken,incompleteSearch,files(${fields})`,
          supportsAllDrives: true,
          includeItemsFromAllDrives: true,
        },
        options(parent, key),
      );
      return { ...data, files: data.files || [] };
    },
  };
  return sharedReader;
}
export async function walkFolder(
  reader: DriveReader,
  root: DriveFile,
  onFiles: (files: DriveFile[], folderName: string) => Promise<void>,
  deadline: number,
) {
  const queue = [root],
    visited = new Set<string>();
  while (queue.length) {
    if (Date.now() > deadline)
      throw new Error(
        "Update took too long. Imported assets are safe; click Update to retry.",
      );
    const folder = queue.shift()!;
    if (!folder.id || visited.has(folder.id)) continue;
    visited.add(folder.id);
    let token: string | undefined;
    do {
      if (Date.now() > deadline)
        throw new Error(
          "Update took too long. Imported assets are safe; click Update to retry.",
        );
      const page = await reader.list(folder.id, token, folder.resourceKey);
      if (page.incompleteSearch)
        throw new Error(
          "Google returned an incomplete folder search. Please retry.",
        );
      await onFiles(
        page.files.filter((f) => f.id && isMedia(f)),
        folder.name || root.name || "Drive",
      );
      queue.push(...page.files.filter((f) => f.mimeType === folderMime));
      token = page.nextPageToken || undefined;
    } while (token);
  }
}
