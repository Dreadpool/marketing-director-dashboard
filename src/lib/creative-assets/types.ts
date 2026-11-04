export const assetStatuses = ["New", "Rejected", "Saved", "Used"] as const;
export type AssetStatus = (typeof assetStatuses)[number];
export type Brand = "SLE" | "NWL";
export interface Asset {
  id: string;
  name: string;
  mimeType: string;
  sourceId: string;
  folderName: string;
  brand: Brand;
  status: AssetStatus;
  revision: number;
  unavailable: boolean;
  modifiedTime: string | null;
  resourceKey: string | null;
}
export interface AssetSource {
  id: string;
  name: string;
  brand: Brand;
  lastSyncedAt: string | null;
  lastError: string | null;
}
export interface StatusChange {
  id: string;
  status: AssetStatus;
  revision: number;
}
