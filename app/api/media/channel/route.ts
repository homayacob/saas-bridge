import { limit, tooMany } from "@/lib/ratelimit";
// On-demand video variant per sales channel (partner): new scene in the channel's aspect from the real photo, then a 6 s clip.
import { editScene, rehost, submitVideo } from "@/lib/fal";
import { getKit, saveKit } from "@/lib/store";
import type { ChannelVideo } from "@/lib/types";

export const maxDuration = 60;

const CHANNELS: Record<string, { label: string; aspect: ChannelVideo["aspect"]; hint: string }> = {
  marketplace: { label: "Pazaryeri ürün videosu", aspect: "1:1", hint: "Square framing, product centred, clean premium surface." },
  reels: { label: "Reels / TikTok", aspect: "9:16", hint: "Vertical framing, product in the middle third, space above and below." },
  web: { label: "Web / YouTube", aspect: "16:9", hint: "Wide framing, product slightly off-centre, calm background with depth." },
};
const MAX_PER_KIT = 3;
const FALLBACK_SCENE = "A calm, premium, natural everyday setting where this product is typically used, soft daylight.";
const FALLBACK_MOTION = "Slow cinematic push-in on the product.";

export async function POST(req: Request) {
  const gWait = limit("channel:global", 10, 3_600_000);
  if (gWait) return tooMany(gWait, "Saatlik kanal videosu sınırına ulaşıldı.");
  const body = (await req.json().catch(() => ({}))) as { kitId?: string; channel?: string };
  const def = body.channel ? CHANNELS[body.channel] : undefined;
  if (!def || !body.channel) return Response.json({ error: "Bilinmeyen kanal" }, { status: 400 });
  const kit = body.kitId ? await getKit(body.kitId) : null;
  if (!kit || !kit.product?.images?.length) return Response.json({ error: "Kit ya da ürün fotoğrafı bulunamadı" }, { status: 404 });

  const channels = (kit.media.channels ??= {});
  const existing = channels[body.channel];
  if (existing && (existing.state === "running" || existing.state === "done")) return Response.json(existing);
  const used = Object.values(channels).filter((c) => c.state === "running" || c.state === "done").length;
  if (used >= MAX_PER_KIT) return Response.json({ error: "Bu kit için kanal videosu sınırına ulaşıldı" }, { status: 429 });

  const cv: ChannelVideo = { channel: body.channel, label: def.label, aspect: def.aspect, state: "running" };
  try {
    const src = await rehost(kit.product.images[0], kit.product.url);
    cv.sceneUrl = await editScene(src, `${kit.media.scenePrompt ?? FALLBACK_SCENE} ${def.hint}`, def.aspect);
    const job = await submitVideo(cv.sceneUrl, null, FALLBACK_MOTION, def.aspect);
    cv.video = { ...job, status: "IN_QUEUE" };
  } catch (e) {
    cv.state = "failed";
    cv.error = (e as Error).message;
  }
  // Re-read before writing so a concurrent save (e.g. main video status) is not lost.
  const fresh = (await getKit(kit.id)) ?? kit;
  fresh.media.channels = { ...(fresh.media.channels ?? {}), [body.channel]: cv };
  await saveKit(fresh).catch(() => {});
  return Response.json(cv, { status: cv.state === "failed" ? 502 : 200 });
}
