import { clientIp, limit, tooMany } from "@/lib/ratelimit";
import React from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { getKit } from "@/lib/store";
import { KitPdf, registerFonts } from "@/lib/pdf";

export const maxDuration = 60;

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const pWait = limit(`pdf:${clientIp(req)}`, 20, 600_000);
  if (pWait) return tooMany(pWait);
  const { id } = await ctx.params;
  const kit = await getKit(id);
  if (!kit || !kit.product) return Response.json({ error: "Kit bulunamadı" }, { status: 404 });
  const fwdHost = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? new URL(req.url).host;
  const proto = req.headers.get("x-forwarded-proto") ?? (fwdHost.startsWith("localhost") ? "http" : "https");
  const origin = `${proto}://${fwdHost}`;
  registerFonts();
  const buf = await renderToBuffer(React.createElement(KitPdf, { kit, kitUrl: `${origin}/kit/${id}` }) as never);
  const safe = kit.product.name.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 50);
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${new URL(req.url).searchParams.has("inline") ? "inline" : "attachment"}; filename="satis-kiti-${encodeURIComponent(safe)}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
