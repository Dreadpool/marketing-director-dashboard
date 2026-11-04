"use client";
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckSquare,
  Copy,
  ImageIcon,
  Loader2,
  Play,
  RefreshCw,
  Search,
  Settings2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  assetStatuses,
  type AssetStatus,
  type Asset,
  type AssetSource,
  type StatusChange,
} from "@/lib/creative-assets/types";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (res.status === 401) {
    location.assign("/login?next=/workflows/creative-assets");
    throw new Error("Please sign in.");
  }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed.");
  return data;
}
const description: Record<AssetStatus, string> = {
  New: "Not reviewed yet",
  Rejected: "Not useful for social",
  Saved: "Worth using",
  Used: "Already used in a post",
};
const symbol: Record<AssetStatus, string> = {
  New: "○",
  Rejected: "×",
  Saved: "◇",
  Used: "✓",
};
function originalUrl(asset: Asset, preview = false) {
  const url = new URL(
    `https://drive.google.com/file/d/${asset.id}/${preview ? "preview" : "view"}`,
  );
  if (asset.resourceKey) url.searchParams.set("resourcekey", asset.resourceKey);
  return url.toString();
}
function Thumbnail({ asset }: { asset: Asset }) {
  const [failed, setFailed] = useState(false);
  if (failed || asset.unavailable)
    return (
      <div className="flex aspect-[4/3] items-center justify-center bg-muted/30 text-muted-foreground">
        <ImageIcon className="size-8" />
        <span className="sr-only">Preview unavailable</span>
      </div>
    );
  return (
    <img
      src={`/api/creative-assets/${asset.id}/thumbnail`}
      alt=""
      loading="lazy"
      className="aspect-[4/3] w-full object-cover"
      onError={() => setFailed(true)}
    />
  );
}

export function AssetLibrary() {
  const [assets, setAssets] = useState<Asset[]>([]),
    [sources, setSources] = useState<AssetSource[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [active, setActive] = useState<AssetStatus>("New"),
    [search, setSearch] = useState(""),
    [brand, setBrand] = useState(""),
    [sourceId, setSourceId] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set()),
    [queue, setQueue] = useState<string[]>([]),
    [cursor, setCursor] = useState(0),
    [viewerOpen, setViewerOpen] = useState(false);
  const [saving, setSaving] = useState(false),
    [updating, setUpdating] = useState(false),
    [progress, setProgress] = useState(""),
    [notice, setNotice] = useState(""),
    [undo, setUndo] = useState<StatusChange[] | null>(null);
  const [settings, setSettings] = useState(false),
    [folderUrl, setFolderUrl] = useState(""),
    [folderBrand, setFolderBrand] = useState("SLE"),
    [adding, setAdding] = useState(false);
  const load = useCallback(async () => {
    const data = await request<{ assets: Asset[]; sources: AssetSource[] }>(
      "/api/creative-assets",
    );
    setAssets((previous) => {
      const local = new Map(previous.map((asset) => [asset.id, asset]));
      return data.assets.map((asset) => {
        const current = local.get(asset.id);
        return current && current.revision > asset.revision
          ? { ...asset, status: current.status, revision: current.revision }
          : asset;
      });
    });
    setSources(data.sources);
  }, []);
  useEffect(() => {
    load()
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [load]);
  const visible = assets.filter(
    (a) =>
      a.status === active &&
      (!brand || a.brand === brand) &&
      (!sourceId || a.sourceId === sourceId) &&
      `${a.name} ${a.folderName}`.toLowerCase().includes(search.toLowerCase()),
  );
  const current = assets.find((a) => a.id === queue[cursor]);
  const clearSelection = () => setSelected(new Set());
  async function copyForChatGPT() {
    const chosen = assets.filter((asset) => selected.has(asset.id));
    const text = [
      "Let’s work on these creative assets for social media.",
      "Review the originals if you can access them, then help me develop angles, hooks, and edit ideas. If you cannot inspect the footage, tell me before making suggestions about its contents.",
      ...chosen.map((asset, index) =>
        [
          `${index + 1}. ${asset.name}`,
          `Brand: ${asset.brand} | Status: ${asset.status}`,
          `Folder: ${asset.folderName}`,
          `Drive file ID: ${asset.id}`,
          `Original: ${originalUrl(asset)}`,
          ...(asset.unavailable
            ? ["Currently unavailable in the library."]
            : []),
        ].join("\n"),
      ),
    ].join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setNotice(
        `Copied ${chosen.length} ${chosen.length === 1 ? "asset" : "assets"}. Paste into ChatGPT and tell it what you want to make.`,
      );
    } catch {
      setError(
        "Couldn’t copy to the clipboard. Allow clipboard access in your browser and try again.",
      );
    }
  }
  const save = useCallback(
    async (changes: StatusChange[], isUndo = false) => {
      if (saving || !changes.length) return false;
      setSaving(true);
      setError("");
      try {
        const before = new Map(assets.map((a) => [a.id, a.status]));
        const data = await request<{
          assets: { id: string; status: AssetStatus; revision: number }[];
        }>("/api/creative-assets/status", {
          method: "PATCH",
          body: JSON.stringify({ changes }),
        });
        const updated = new Map(data.assets.map((a) => [a.id, a]));
        setAssets((prev) =>
          prev.map((a) =>
            updated.has(a.id) ? { ...a, ...updated.get(a.id)! } : a,
          ),
        );
        setUndo(
          isUndo
            ? null
            : data.assets.map((a) => ({
                id: a.id,
                status: before.get(a.id)!,
                revision: a.revision,
              })),
        );
        setNotice(
          isUndo
            ? "Change undone."
            : `${changes.length === 1 ? "Asset" : changes.length + " assets"} moved to ${changes[0].status}.`,
        );
        setSelected(new Set());
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not save.");
        await load().catch(() => {});
        return false;
      } finally {
        setSaving(false);
      }
    },
    [assets, load, saving],
  );
  const triage = useCallback(
    async (status: AssetStatus) => {
      if (!current || saving) return;
      const changed =
        current.status === status ||
        (await save([{ id: current.id, status, revision: current.revision }]));
      if (changed) {
        if (cursor < queue.length - 1) setCursor((c) => c + 1);
        else setViewerOpen(false);
      }
    },
    [current, cursor, queue.length, save, saving],
  );
  useEffect(() => {
    if (!viewerOpen) return;
    function key(e: KeyboardEvent) {
      if ((e.target as HTMLElement)?.closest("input,textarea,select,iframe"))
        return;
      if ((e.metaKey || e.ctrlKey) && e.key === "z" && undo) {
        e.preventDefault();
        void save(undo, true);
      }
      if (saving) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setCursor((c) => Math.min(c + 1, queue.length - 1));
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setCursor((c) => Math.max(0, c - 1));
      }
      if (["1", "2", "3", "4"].includes(e.key)) {
        e.preventDefault();
        void triage(assetStatuses[Number(e.key) - 1]);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [queue.length, save, saving, triage, undo, viewerOpen]);
  async function update(ids = sources.map((s) => s.id)) {
    if (updating) return;
    setUpdating(true);
    setError("");
    setNotice("");
    let imported = 0;
    const errors: string[] = [];
    for (const id of ids) {
      setProgress(sources.find((s) => s.id === id)?.name || "Drive folder");
      try {
        const result = await request<{ imported: number }>(
          `/api/creative-assets/sources/${id}/sync`,
          { method: "POST" },
        );
        imported += result.imported;
      } catch (e) {
        errors.push(e instanceof Error ? e.message : "Update failed.");
      }
    }
    try {
      await load();
    } catch (e) {
      errors.push(e instanceof Error ? e.message : "Could not reload assets.");
    }
    setUpdating(false);
    setProgress("");
    setNotice(
      `${imported} new ${imported === 1 ? "asset" : "assets"} found.${errors.length ? " Update incomplete." : " Library updated."}`,
    );
    if (errors.length) setError(errors.join(" "));
  }
  async function addFolder(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    setError("");
    try {
      await request<{ id: string }>("/api/creative-assets/sources", {
        method: "POST",
        body: JSON.stringify({ url: folderUrl, brand: folderBrand }),
      });
      setFolderUrl("");
      await load();
      setNotice(
        "Folder connected. Click Update from Drive to import its assets.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add folder.");
    } finally {
      setAdding(false);
    }
  }
  function statusButtons(ids: string[]) {
    return assetStatuses.map((status) => (
      <Button
        key={status}
        size="sm"
        variant="outline"
        disabled={saving || status === active}
        onClick={() =>
          void save(
            assets
              .filter((a) => ids.includes(a.id))
              .map((a) => ({ id: a.id, status, revision: a.revision })),
          )
        }
      >
        {status}
      </Button>
    ));
  }
  const feedback = (
    <>
      {error && (
        <p
          role="alert"
          className="rounded-md border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-300"
        >
          {error}
        </p>
      )}
      {notice && (
        <div
          role="status"
          className="flex items-center gap-3 text-sm text-muted-foreground"
        >
          <span>{notice}</span>
          {undo && (
            <Button
              size="sm"
              variant="ghost"
              className="text-gold"
              disabled={saving}
              onClick={() => void save(undo, true)}
            >
              Undo
            </Button>
          )}
        </div>
      )}
    </>
  );
  return (
    <div className="mx-auto max-w-[1600px] pb-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Creative Asset Triage
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review what’s new. Keep what’s useful.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setSettings(true)}>
            <Settings2 className="size-4" />
            Folders
            <span className="text-muted-foreground">{sources.length}</span>
          </Button>
          <Button
            onClick={() => void update()}
            disabled={updating || loading || !sources.length}
          >
            <RefreshCw className={cn("size-4", updating && "animate-spin")} />
            {updating ? "Updating…" : "Update from Drive"}
          </Button>
        </div>
      </header>
      <div className="mt-4 space-y-2">
        {!viewerOpen && !settings && feedback}
        {updating && (
          <p role="status" className="text-xs text-muted-foreground">
            Checking {progress}… You can keep reviewing while this finishes.
          </p>
        )}
      </div>
      <nav
        aria-label="Asset status"
        className="mt-7 flex gap-6 border-b border-border"
      >
        {assetStatuses.map((status) => (
          <button
            key={status}
            aria-current={active === status ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 border-b-2 pb-3 text-sm transition-colors",
              active === status
                ? "border-gold text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
            onClick={() => {
              setActive(status);
              clearSelection();
            }}
          >
            {status}
            <span
              className={cn(
                "text-xs tabular-nums",
                active === status ? "text-gold" : "text-muted-foreground/60",
              )}
            >
              {assets.filter((a) => a.status === status).length}
            </span>
          </button>
        ))}
      </nav>
      <div className="flex flex-wrap items-center gap-3 py-5">
        <div className="relative min-w-44 flex-1 sm:max-w-sm">
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input
            aria-label="Search assets"
            placeholder="Search files or folders…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              clearSelection();
            }}
            className="pl-9"
          />
        </div>
        <select
          aria-label="Brand"
          value={brand}
          onChange={(e) => {
            setBrand(e.target.value);
            clearSelection();
          }}
          className="rounded-md border border-input bg-card px-3 py-2 text-sm"
        >
          <option value="">Both brands</option>
          <option value="SLE">SLE</option>
          <option value="NWL">NWL</option>
        </select>
        <select
          aria-label="Source folder"
          value={sourceId}
          onChange={(e) => {
            setSourceId(e.target.value);
            clearSelection();
          }}
          className="max-w-60 rounded-md border border-input bg-card px-3 py-2 text-sm"
        >
          <option value="">All folders</option>
          {sources.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <span className="ml-auto text-xs text-muted-foreground">
          {visible.length} assets
        </span>
      </div>
      <div className="mb-4 flex min-h-9 flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {selected.size ? (
          <>
            <Button size="sm" variant="ghost" onClick={clearSelection}>
              <X className="size-3" />
              {selected.size} selected
            </Button>
            <div className="ml-auto flex flex-wrap gap-1">
              <Button
                size="sm"
                variant="outline"
                onClick={() => void copyForChatGPT()}
              >
                <Copy className="size-3" />
                Copy for ChatGPT
              </Button>
              {statusButtons([...selected])}
            </div>
          </>
        ) : (
          <>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                aria-label="Select all visible assets"
                disabled={!visible.length}
                className="accent-gold"
                onChange={(e) =>
                  setSelected(
                    new Set(e.target.checked ? visible.map((a) => a.id) : []),
                  )
                }
              />
              Select all
            </label>
            <span className="ml-auto">{description[active]}</span>
          </>
        )}
      </div>
      {loading ? (
        <div className="flex min-h-60 items-center justify-center gap-3 text-muted-foreground">
          <Loader2 className="size-5 animate-spin" />
          Loading assets…
        </div>
      ) : visible.length ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {visible.map((asset) => (
            <article key={asset.id} className="group min-w-0">
              <div
                className={cn(
                  "relative overflow-hidden rounded-lg bg-card ring-1",
                  selected.has(asset.id)
                    ? "ring-gold"
                    : "ring-border hover:ring-muted-foreground/50",
                )}
              >
                <button
                  aria-label={`Preview ${asset.name}`}
                  className="block w-full"
                  onClick={() => {
                    setQueue(visible.map((a) => a.id));
                    setCursor(visible.findIndex((a) => a.id === asset.id));
                    setViewerOpen(true);
                  }}
                >
                  <Thumbnail
                    key={`${asset.id}-${asset.modifiedTime}-${asset.unavailable}`}
                    asset={asset}
                  />
                  {asset.mimeType.startsWith("video/") && (
                    <span className="absolute bottom-2 left-2 rounded bg-black/70 p-1 text-white">
                      <Play className="size-3" />
                    </span>
                  )}
                  <span className="absolute bottom-2 right-2 rounded bg-black/65 px-1.5 py-0.5 text-[10px] text-white">
                    {asset.brand}
                  </span>
                </button>
                <input
                  aria-label={`Select ${asset.name}`}
                  type="checkbox"
                  checked={selected.has(asset.id)}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setSelected((prev) => {
                      const next = new Set(prev);
                      if (checked) next.add(asset.id);
                      else next.delete(asset.id);
                      return next;
                    });
                  }}
                  className="absolute left-3 top-3 size-4 cursor-pointer accent-gold sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 sm:checked:opacity-100"
                />
              </div>
              <p title={asset.name} className="mt-2.5 truncate text-[13px]">
                {asset.name}
              </p>
              <p
                title={asset.folderName}
                className="mt-1 truncate text-xs text-muted-foreground"
              >
                {asset.unavailable
                  ? "Original unavailable · decision retained"
                  : asset.folderName}
              </p>
            </article>
          ))}
        </div>
      ) : (
        <div className="flex min-h-64 flex-col items-center justify-center rounded-lg border border-dashed border-border p-8 text-center">
          <CheckSquare className="mb-4 size-7 text-muted-foreground" />
          <h2 className="font-medium">
            {!sources.length
              ? "Connect your creator folders"
              : search || brand || sourceId
                ? "No matching assets"
                : active === "New"
                  ? "You’re all caught up"
                  : `No ${active.toLowerCase()} assets`}
          </h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            {!sources.length
              ? "Add Google Drive folders, then update to bring in photos and videos."
              : search || brand || sourceId
                ? "Try another search or folder."
                : active === "New"
                  ? "Click Update from Drive when you’re ready to check for new files."
                  : "Change an asset’s status to put it here."}
          </p>
          {!sources.length && (
            <Button className="mt-5" onClick={() => setSettings(true)}>
              Add a Drive folder
            </Button>
          )}
        </div>
      )}
      <p className="mt-8 border-t border-border pt-4 text-xs text-muted-foreground">
        Originals stay in Drive. Statuses are shared here. Updates run only when
        you click Update from Drive.
      </p>
      <Dialog
        open={viewerOpen}
        onOpenChange={(open) => {
          if (!saving) setViewerOpen(open);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="max-h-[95dvh] w-[calc(100%-1.5rem)] gap-0 overflow-auto p-0 sm:max-w-[1400px]"
        >
          {current && (
            <>
              <header className="flex items-center gap-2 border-b border-border px-4 py-3">
                <DialogTitle className="min-w-0 flex-1 truncate text-sm font-normal">
                  {current.name}
                </DialogTitle>
                <span className="text-xs text-muted-foreground">
                  {cursor + 1} / {queue.length}
                </span>
                <Button
                  aria-label="Previous asset"
                  size="icon-sm"
                  variant="ghost"
                  disabled={saving || cursor === 0}
                  onClick={() => setCursor((c) => c - 1)}
                >
                  <ArrowLeft className="size-4" />
                </Button>
                <Button
                  aria-label="Next asset"
                  size="icon-sm"
                  variant="ghost"
                  disabled={saving || cursor === queue.length - 1}
                  onClick={() => setCursor((c) => c + 1)}
                >
                  <ArrowRight className="size-4" />
                </Button>
                <Button
                  aria-label="Close preview"
                  size="icon-sm"
                  variant="ghost"
                  disabled={saving}
                  onClick={() => setViewerOpen(false)}
                >
                  <X className="size-4" />
                </Button>
              </header>
              <DialogDescription className="sr-only">
                Review the original in Drive and choose its status.
              </DialogDescription>
              <div className="grid md:grid-cols-[minmax(0,1fr)_270px]">
                <div className="flex h-[40dvh] items-center justify-center bg-black/50 md:h-[72dvh]">
                  {current.unavailable ? (
                    <p className="p-8 text-center text-sm text-muted-foreground">
                      The original is unavailable. Your decision is still saved.
                    </p>
                  ) : (
                    <iframe
                      key={current.id}
                      src={originalUrl(current, true)}
                      title={`Drive preview: ${current.name}`}
                      className="h-full w-full border-0"
                      allow="autoplay; fullscreen"
                      allowFullScreen
                      referrerPolicy="no-referrer"
                    />
                  )}
                </div>
                <aside className="flex flex-col border-t border-border p-5 md:border-l md:border-t-0">
                  <p className="text-xs text-muted-foreground">
                    {current.brand} ·{" "}
                    {current.mimeType.startsWith("video/") ? "Video" : "Image"}
                  </p>
                  <p className="mt-3 break-words text-sm">{current.name}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {current.folderName}
                  </p>
                  <p className="mb-3 mt-7 text-xs uppercase tracking-wider text-muted-foreground">
                    Status
                  </p>
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-1">
                    {assetStatuses.map((status, i) => (
                      <Button
                        key={status}
                        variant="outline"
                        aria-pressed={current.status === status}
                        disabled={saving}
                        className={cn(
                          "justify-start",
                          current.status === status &&
                            "border-gold/40 bg-gold/10 text-gold",
                        )}
                        onClick={() => void triage(status)}
                      >
                        <span className="w-4">{symbol[status]}</span>
                        {status}
                        <kbd className="ml-auto text-[10px] opacity-40">
                          {i + 1}
                        </kbd>
                      </Button>
                    ))}
                  </div>
                  <p className="mt-4 text-xs text-muted-foreground">
                    Choose a status to show the next asset.
                  </p>
                  <a
                    href={originalUrl(current)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 text-xs underline underline-offset-4"
                  >
                    Open original in Drive ↗
                  </a>
                  <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                    If the preview asks you to sign in, open the original using
                    your SLE Google account.
                  </p>
                  <div className="mt-auto space-y-2 pt-6">{feedback}</div>
                </aside>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={settings} onOpenChange={setSettings}>
        <DialogContent className="sm:max-w-lg">
          <DialogTitle>Connected Drive folders</DialogTitle>
          <DialogDescription>
            Subfolders are included. Adding a folder doesn’t copy or move the
            originals.
          </DialogDescription>
          <div className="max-h-64 space-y-3 overflow-auto">
            {sources.map((s) => (
              <div key={s.id} className="rounded-md border border-border p-3">
                <div className="flex items-center gap-2 text-sm">
                  <Check className="size-3 text-gold" />
                  <a
                    href={`https://drive.google.com/drive/folders/${s.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="truncate underline underline-offset-4"
                  >
                    {s.name}
                  </a>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {s.brand}
                  </span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {s.lastSyncedAt
                    ? `Updated ${new Date(s.lastSyncedAt).toLocaleString()}`
                    : "Not updated yet"}
                </p>
                {s.lastError && (
                  <p className="mt-1 text-xs text-red-300">{s.lastError}</p>
                )}
              </div>
            ))}
          </div>
          <form
            onSubmit={addFolder}
            className="space-y-3 border-t border-border pt-4"
          >
            <label className="block text-sm">
              Google Drive folder link
              <Input
                required
                type="url"
                placeholder="https://drive.google.com/drive/folders/…"
                value={folderUrl}
                onChange={(e) => setFolderUrl(e.target.value)}
                className="mt-2"
              />
            </label>
            <div className="flex items-center gap-3">
              <select
                aria-label="Folder brand"
                className="rounded-md border border-input bg-card px-3 py-2 text-sm"
                value={folderBrand}
                onChange={(e) => setFolderBrand(e.target.value)}
              >
                <option value="SLE">SLE</option>
                <option value="NWL">NWL</option>
              </select>
              <Button type="submit" disabled={adding}>
                {adding ? "Connecting…" : "Add folder"}
              </Button>
            </div>
          </form>
          {feedback}
        </DialogContent>
      </Dialog>
    </div>
  );
}
