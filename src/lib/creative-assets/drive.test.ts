import { describe, expect, it, vi } from "vitest";
import {
  folderMime,
  parseFolder,
  walkFolder,
  type DriveReader,
  type DriveFile,
} from "./drive";
describe("manual folder discovery", () => {
  it("validates Drive folder links and preserves resource keys", () => {
    expect(
      parseFolder(
        "https://drive.google.com/drive/folders/abc123456789?resourcekey=key",
      ),
    ).toEqual({ id: "abc123456789", resourceKey: "key" });
    expect(() =>
      parseFolder("https://evil.test/drive/folders/abc123456789"),
    ).toThrow();
    expect(() =>
      parseFolder("https://drive.google.com/file/d/abc123456789/view"),
    ).toThrow();
  });
  it("follows pagination and nested folders, ignores documents and prevents cycles", async () => {
    const seen: string[] = [];
    const reader: DriveReader = {
      get: vi.fn(),
      list: vi.fn(async (parent, token) => {
        if (parent === "root" && !token)
          return {
            files: [
              { id: "child", name: "Creator", mimeType: folderMime },
              { id: "photo", mimeType: "image/jpeg" },
            ],
            nextPageToken: "page2",
          };
        if (parent === "root")
          return {
            files: [
              { id: "video", mimeType: "video/mp4" },
              { id: "doc", mimeType: "application/pdf" },
            ],
          };
        return {
          files: [
            { id: "nested", mimeType: "video/quicktime" },
            { id: "root", mimeType: folderMime },
          ],
        };
      }),
    };
    await walkFolder(
      reader,
      { id: "root", name: "Content" },
      async (files: DriveFile[]) => {
        seen.push(...files.map((f) => f.id!));
      },
      Date.now() + 10000,
    );
    expect(seen).toEqual(["photo", "video", "nested"]);
    expect(reader.list).toHaveBeenCalledTimes(3);
  });
  it("does not report success for incomplete searches or API failures", async () => {
    const incomplete: DriveReader = {
      get: vi.fn(),
      list: vi.fn(async () => ({ files: [], incompleteSearch: true })),
    };
    await expect(
      walkFolder(incomplete, { id: "root" }, async () => {}, Date.now() + 1000),
    ).rejects.toThrow("incomplete");
    const failed: DriveReader = {
      get: vi.fn(),
      list: vi.fn(async () => {
        throw Error("quota");
      }),
    };
    await expect(
      walkFolder(failed, { id: "root" }, async () => {}, Date.now() + 1000),
    ).rejects.toThrow("quota");
  });
  it("bounds runtime without discarding already imported assets", async () => {
    const reader: DriveReader = { get: vi.fn(), list: vi.fn() };
    await expect(
      walkFolder(reader, { id: "root" }, async () => {}, Date.now() - 1),
    ).rejects.toThrow("too long");
    expect(reader.list).not.toHaveBeenCalled();
  });
});
