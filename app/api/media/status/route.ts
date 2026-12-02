import { VIDEO_MODEL_PAIR, VIDEO_MODEL_SINGLE, videoStatus } from "@/lib/fal";
import { getKit, saveKit } from "@/lib/store";

const MODELS = new Set([VIDEO_MODEL_PAIR, VIDEO_MODEL_SINGLE]);

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const model = q.get("model") ?? "";
  const id = q.get("id") ?? "";
  const kitId = q.get("kit");
  if (!MODELS.has(model) || !/^[a-zA-Z0-9-]{8,64}$/.test(id)) return Response.json({ error: "geçersiz istek" }, { status: 400 });
  try {
    const st = await videoStatus({ model, requestId: id });
    // Persist the finished video into the shared kit so the public link and PDF show it.
    if (kitId && (st.status === "COMPLETED" || st.status === "FAILED")) {
      const kit = await getKit(kitId);
      if (kit?.media.video?.requestId === id && !kit.media.video.url && kit.media.video.status !== "FAILED") {
        kit.media.video = { ...kit.media.video, status: st.status, url: st.url, error: st.error };
        kit.media.nodes.video = st.status === "COMPLETED" ? "done" : "failed";
        if (kit.phase === "video") kit.phase = "content";
        await saveKit(kit).catch(() => {});
      }
    }
    return Response.json(st, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ status: "FAILED", error: (e as Error).message }, { status: 200 });
  }
}
