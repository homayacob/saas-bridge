// Kit storage: Vercel Blob in production, local .kits/ folder in dev (no token).
import "server-only";
import { promises as fs } from "fs";
import path from "path";
import type { Kit } from "./types";

const useBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;
const LOCAL = path.join(process.cwd(), ".kits");

export async function saveKit(kit: Kit): Promise<void> {
  const body = JSON.stringify(kit);
  if (useBlob()) {
    const { put } = await import("@vercel/blob");
    await put(`kits/${kit.id}.json`, body, {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 60,
    });
    return;
  }
  await fs.mkdir(LOCAL, { recursive: true });
  await fs.writeFile(path.join(LOCAL, `${kit.id}.json`), body);
}

export async function getKit(id: string): Promise<Kit | null> {
  if (!/^[a-z0-9-]{6,40}$/i.test(id)) return null;
  try {
    if (useBlob()) {
      const { head } = await import("@vercel/blob");
      const meta = await head(`kits/${id}.json`);
      const res = await fetch(`${meta.url}?t=${Date.now()}`, { cache: "no-store" });
      return res.ok ? ((await res.json()) as Kit) : null;
    }
    return JSON.parse(await fs.readFile(path.join(LOCAL, `${id}.json`), "utf8")) as Kit;
  } catch {
    return null;
  }
}

export interface KitSummary {
  id: string;
  name: string;
  image?: string;
  site: string;
  createdAt: string;
}

export async function listKits(limit = 6): Promise<KitSummary[]> {
  try {
    let kits: Kit[] = [];
    if (useBlob()) {
      const { list } = await import("@vercel/blob");
      const { blobs } = await list({ prefix: "kits/", limit: 50 });
      const recent = blobs.sort((a, b) => +new Date(b.uploadedAt) - +new Date(a.uploadedAt)).slice(0, limit * 2);
      kits = (await Promise.all(recent.map((b) => fetch(b.url).then((r) => (r.ok ? r.json() : null)).catch(() => null)))).filter(Boolean);
    } else {
      const files = await fs.readdir(LOCAL).catch(() => []);
      kits = await Promise.all(files.filter((f) => f.endsWith(".json")).map(async (f) => JSON.parse(await fs.readFile(path.join(LOCAL, f), "utf8"))));
    }
    return kits
      .filter((k) => k.status === "done" && k.product)
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
      .slice(0, limit)
      .map((k) => ({ id: k.id, name: k.product!.name, image: k.media.sceneUrl ?? k.product!.images[0], site: k.product!.site, createdAt: k.createdAt }));
  } catch {
    return [];
  }
}

/** Kits created by one account (local store). */
export async function listKitsByOwner(ownerId: string) {
  const out: { id: string; name: string; image?: string; site: string; createdAt: string; status: string }[] = [];
  try {
    const files = await fs.readdir(LOCAL);
    for (const f of files) {
      if (!f.endsWith(".json")) continue;
      try {
        const k = JSON.parse(await fs.readFile(path.join(LOCAL, f), "utf8")) as Kit;
        if (k.ownerId !== ownerId) continue;
        out.push({ id: k.id, name: k.product?.name ?? k.inputUrl, image: k.media.sceneUrl ?? k.product?.images[0], site: k.product?.site ?? "", createdAt: k.createdAt, status: k.status });
      } catch {}
    }
  } catch {}
  return out.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}
