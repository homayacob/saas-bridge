"use client";

import { useEffect, useState } from "react";
import { Clock, Heart } from "lucide-react";

/* Favorites + recently viewed kits, stored only in this browser (no personal data). */
export interface SavedKit {
  id: string;
  name: string;
  image?: string;
  site?: string;
  at: string;
}
const FAV = "hoelia-favs-v1";
const RECENT = "hoelia-recent-v1";

function read(key: string): SavedKit[] {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]") as SavedKit[];
  } catch {
    return [];
  }
}
function write(key: string, v: SavedKit[]) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
    window.dispatchEvent(new Event("hoelia-saved"));
  } catch {}
}

function useSaved(key: string) {
  const [items, setItems] = useState<SavedKit[]>([]);
  useEffect(() => {
    const load = () => setItems(read(key));
    load();
    window.addEventListener("hoelia-saved", load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener("hoelia-saved", load);
      window.removeEventListener("storage", load);
    };
  }, [key]);
  return items;
}

/** Records a kit view (call on kit pages). */
export function RecentTracker({ kit }: { kit: Omit<SavedKit, "at"> }) {
  useEffect(() => {
    if (!kit.id || !kit.name) return;
    const list = read(RECENT).filter((k) => k.id !== kit.id);
    write(RECENT, [{ ...kit, at: new Date().toISOString() }, ...list].slice(0, 12));
  }, [kit.id, kit.name, kit.image, kit.site]);
  return null;
}

export function FavoriteButton({ kit }: { kit: Omit<SavedKit, "at"> }) {
  const favs = useSaved(FAV);
  const on = favs.some((k) => k.id === kit.id);
  const toggle = () => {
    const list = read(FAV).filter((k) => k.id !== kit.id);
    write(FAV, on ? list : [{ ...kit, at: new Date().toISOString() }, ...list].slice(0, 50));
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? "Favorilerden çıkar" : "Favorilere ekle"}
      className={`flex h-11 items-center gap-2 rounded-xl border px-3 text-sm font-semibold ${on ? "border-brick/40 bg-brick/5 text-brick" : "border-line bg-white text-navy hover:bg-page"}`}
    >
      <Heart size={18} aria-hidden fill={on ? "currentColor" : "none"} />
      <span className="hidden sm:inline">{on ? "Favoride" : "Favorilere ekle"}</span>
    </button>
  );
}

function Row({ title, Icon, items, empty }: { title: string; Icon: typeof Heart; items: SavedKit[]; empty: string }) {
  return (
    <div>
      <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.1em] text-navy-2">
        <Icon size={16} aria-hidden /> {title}
      </h3>
      {items.length ? (
        <ul className="mt-3 flex gap-3 overflow-x-auto pb-2">
          {items.map((k) => (
            <li key={k.id} className="w-40 shrink-0">
              <a href={`/kit/${k.id}`} className="block rounded-xl border border-line bg-white p-2 hover:shadow-md">
                {k.image ? (
                  <img referrerPolicy="no-referrer" src={k.image} alt="" className="aspect-square w-full rounded-lg bg-page object-cover" />
                ) : (
                  <div className="aspect-square w-full rounded-lg bg-page" />
                )}
                <p className="mt-2 line-clamp-2 text-sm font-medium text-ink">{k.name}</p>
                {k.site && <p className="text-xs text-muted">{k.site}</p>}
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted">{empty}</p>
      )}
    </div>
  );
}

/** Favorites + recently viewed lists (home page and panel). Hidden when both are empty unless `always`. */
export function SavedKits({ always = false }: { always?: boolean }) {
  const favs = useSaved(FAV);
  const recent = useSaved(RECENT);
  if (!always && !favs.length && !recent.length) return null;
  return (
    <section aria-label="Favorilerim ve son görüntülenenler" className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <Row title="Favorilerim" Icon={Heart} items={favs} empty="Henüz favori yok. Bir kitte kalp düğmesine basın." />
      <Row title="Son görüntülenenler" Icon={Clock} items={recent} empty="Henüz görüntülenen kit yok." />
    </section>
  );
}
