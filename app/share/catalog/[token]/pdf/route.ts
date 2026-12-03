import { pdfFileName } from "@/lib/horeca/catalog";
import { renderCatalogPdf } from "@/lib/horeca/pdf";
import { loadCatalogImage } from "@/lib/horeca/server";
import { loadSharedCatalog } from "@/lib/horeca/share";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The shared catalog's PDF: the same renderer as the editor's export, from the latest saved data.
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const supabase = await createClient();
  const catalog = await loadSharedCatalog(supabase, (await params).token);
  if (!catalog) return new Response("This link is no longer valid.", { status: 404 });
  const pdf = await renderCatalogPdf(catalog, path => loadCatalogImage(supabase, path));
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${pdfFileName(catalog.language, new Date())}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
