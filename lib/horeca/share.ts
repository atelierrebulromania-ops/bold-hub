import "server-only";
import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import type { CatalogData, CatalogLanguage, SizeUnit } from "./catalog";

// Read-only link to a catalog: whoever has it sees the catalog live in the browser and can download its
// PDF, without an account. The database function behind it returns only the catalog the token belongs to,
// and only its active collections and products (what the PDF shows).

const tokenPattern = /^[A-Za-z0-9_-]{32,64}$/;

export function isShareToken(token: string) {
  return tokenPattern.test(token);
}

export function newShareToken() {
  return randomBytes(24).toString("base64url");
}

type Raw = Omit<CatalogData, "products"> & { products: Array<Record<string, unknown>> };

export async function loadSharedCatalog(supabase: SupabaseClient<Database>, token: string): Promise<CatalogData | null> {
  if (!isShareToken(token)) return null;
  const { data, error } = await supabase.rpc("shared_horeca_catalog", { p_token: token });
  if (error || !data) return null;
  const raw = data as unknown as Raw;
  return {
    ...raw,
    language: raw.language as CatalogLanguage,
    discount_percent: Number(raw.discount_percent),
    products: raw.products.map(product => ({
      id: String(product.id),
      collection_id: String(product.collection_id),
      name: String(product.name),
      price: Number(product.price),
      currency: (product.currency as string | null) ?? null,
      size_value: product.size_value === null ? null : Number(product.size_value),
      size_unit: (product.size_unit as SizeUnit | null) ?? null,
      sku: (product.sku as string | null) ?? null,
      image_path: (product.image_path as string | null) ?? null,
      position: Number(product.position),
      active: true,
      discount_percent: product.discount_percent === null ? null : Number(product.discount_percent),
    })),
  };
}
