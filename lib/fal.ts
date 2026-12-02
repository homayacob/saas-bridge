// fal media generation — image edit from the real product photo, then image-to-video.
import "server-only";
import { fal } from "@fal-ai/client";
import { lookup } from "dns/promises";
import { isPrivateAddress } from "./extract";

let configured = false;

function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error(`${label}: zaman aşımı (${Math.round(ms / 1000)} sn)`)), ms))]);
}
function client() {
  if (!configured) {
    fal.config({ credentials: process.env.FAL_KEY });
    configured = true;
  }
  return fal;
}

export const IMAGE_MODEL = "fal-ai/nano-banana/edit";
export const VIDEO_MODEL_PAIR = "fal-ai/bytedance/seedance/v1/pro/image-to-video"; // supports end_image_url
export const VIDEO_MODEL_SINGLE = "fal-ai/bytedance/seedance/v1/pro/fast/image-to-video";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

/** Download a product image server-side and re-host it on fal storage (avoids CDN hotlink blocks). */
export async function rehost(imageUrl: string, referer?: string): Promise<string> {
  try {
    const u = new URL(imageUrl);
    if (u.protocol !== "https:") throw new Error("yalnızca https");
    const addrs = await lookup(u.hostname, { all: true });
    if (!addrs.length || addrs.some((a) => isPrivateAddress(a.address))) throw new Error("iç ağ adresi engellendi");
    const res = await fetch(imageUrl, {
      redirect: "error",
      headers: { "User-Agent": UA, ...(referer ? { Referer: referer } : {}) },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const type = res.headers.get("content-type") || "image/jpeg";
    if (!type.startsWith("image/")) throw new Error("görsel değil");
    if (Number(res.headers.get("content-length") || 0) > 10_000_000) throw new Error("görsel çok büyük");
    const buf = await res.arrayBuffer();
    if (buf.byteLength > 10_000_000) throw new Error("görsel çok büyük");
    const blob = new Blob([buf], { type });
    return await client().storage.upload(blob);
  } catch {
    return imageUrl.startsWith("https://") ? imageUrl : ""; // fal fetches it itself; never our network
  }
}

/** Usage scene from the real photo; the product must stay identical. */
export type Aspect = "1:1" | "9:16" | "16:9" | "4:5";

export const IMAGE_MODEL_FAST = "fal-ai/flux-pro/kontext";

/**
 * Usage scene from the real photo; the product must stay identical.
 * Hedged: nano-banana first; if it has not finished in 15 s, Flux Kontext starts too; first image wins (60 s cap).
 */
export async function editScene(imageUrl: string, scenePrompt: string, aspect: Aspect = "4:5"): Promise<string> {
  const prompt =
    `${scenePrompt}\n\nKeep the product exactly identical to the reference photo: same shape, proportions, colors, logo, text, buttons and materials. ` +
    `Do not add, remove or change any product feature, accessory or text. Change only the background, surface, lighting and surroundings. ` +
    `Photorealistic, natural light, premium e-commerce lifestyle photo, no text overlays, no watermarks.`;
  const pick = (r: { data: unknown }) => {
    const url = (r.data as { images?: { url: string }[] }).images?.[0]?.url;
    if (!url) throw new Error("fal görsel döndürmedi");
    return url;
  };
  const nano = client()
    .subscribe(IMAGE_MODEL, { input: { prompt, image_urls: [imageUrl], num_images: 1, aspect_ratio: aspect, output_format: "jpeg" } })
    .then(pick);
  const kontextAspect = aspect === "4:5" ? "3:4" : aspect;
  const kontext = new Promise<string>((resolve, reject) => {
    const t = setTimeout(() => {
      client()
        .subscribe(IMAGE_MODEL_FAST, { input: { prompt, image_url: imageUrl, aspect_ratio: kontextAspect, output_format: "jpeg", num_images: 1 } as never })
        .then(pick)
        .then(resolve, reject);
    }, 15000);
    nano.then(() => clearTimeout(t), () => {
      clearTimeout(t);
      client()
        .subscribe(IMAGE_MODEL_FAST, { input: { prompt, image_url: imageUrl, aspect_ratio: kontextAspect, output_format: "jpeg", num_images: 1 } as never })
        .then(pick)
        .then(resolve, reject);
    });
  });
  return withTimeout(Promise.any([nano, kontext]), 60000, "fal görsel").catch((e) => {
    throw e instanceof AggregateError ? new Error("fal görsel üretilemedi") : e;
  });
}

export interface VideoJob {
  model: string;
  requestId: string;
}

/** Submit a 6 s clip: scene -> detail transition when a second real photo exists. Async (queue). */
export async function submitVideo(
  startUrl: string,
  endUrl: string | null,
  motionPrompt: string,
  aspect: "auto" | "1:1" | "9:16" | "16:9" = "auto",
): Promise<VideoJob> {
  const prompt =
    `${motionPrompt} Slow, smooth camera movement. The product stays exactly as in the image; no new features, no text, no logos added. ` +
    `Calm pacing, no flashing or strobing lights, no rapid cuts.`;
  const model = endUrl ? VIDEO_MODEL_PAIR : VIDEO_MODEL_SINGLE;
  const input: Record<string, unknown> = {
    prompt,
    image_url: startUrl,
    duration: "6",
    resolution: "720p",
    aspect_ratio: aspect,
    camera_fixed: false,
  };
  if (endUrl) input.end_image_url = endUrl;
  const { request_id } = await withTimeout(client().queue.submit(model, { input: input as never }), 20000, "fal video kuyruğu");
  return { model, requestId: request_id };
}

export async function videoStatus(job: VideoJob): Promise<{ status: string; url?: string; error?: string }> {
  let st: { status: string };
  try {
    st = await client().queue.status(job.model, { requestId: job.requestId, logs: false });
  } catch {
    return { status: "IN_PROGRESS" }; // transient (timeout / 5xx): poll again
  }
  if (st.status === "COMPLETED") {
    try {
      const r = await client().queue.result(job.model, { requestId: job.requestId });
      const data = r.data as { video?: { url: string } };
      return data.video?.url ? { status: "COMPLETED", url: data.video.url } : { status: "FAILED", error: "video yok" };
    } catch (e) {
      const msg = (e as Error).message || "";
      if (/timeout|gateway|5\d\d|network|fetch failed/i.test(msg)) return { status: "IN_PROGRESS" };
      return { status: "FAILED", error: msg };
    }
  }
  return { status: st.status };
}
