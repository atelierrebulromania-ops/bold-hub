import { loadCatalogImage } from "@/lib/horeca/server";
import { loadSharedCatalog } from "@/lib/horeca/share";
import { shrinkImage } from "@/lib/horeca/shrink";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Product photos for the shared catalog: only with a valid link, and only photos of the products it shows
// (storage also lets visitors read only those). Scaled down for the screen, like in the PDF.
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const supabase = await createClient();
  const catalog = await loadSharedCatalog(supabase, (await params).token);
  if (!catalog) return new Response(null, { status: 403 });
  const path = new URL(request.url).searchParams.get("path") ?? "";
  if (!catalog.products.some(product => product.image_path === path)) return new Response(null, { status: 404 });
  const image = await loadCatalogImage(supabase, path);
  if (!image) return new Response(null, { status: 404 });
  const small = await shrinkImage(image, "product");
  return new Response(new Uint8Array(small.data), {
    headers: { "Content-Type": small.format === "png" ? "image/png" : "image/jpeg", "Cache-Control": "private, max-age=300" },
  });
}
