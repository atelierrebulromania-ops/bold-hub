import type { Metadata } from "next";
import {
  discountedPrice, formatPrice, formatSize, productDiscount, sizeLabel, templateWording, termsOf,
  type CatalogData, type CatalogLanguage, type CatalogProduct,
} from "@/lib/horeca/catalog";
import { loadSharedCatalog } from "@/lib/horeca/share";
import { catalogHeavy, catalogSans, catalogSerif } from "@/lib/horeca/web-fonts";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// The catalog shared by link, in the browser: the same content and look as the PDF (cover, terms,
// collections, product cards), laid out for any screen, always the latest saved version. No account; the
// token is checked on every request and only active collections and products are shown.

const ui: Record<CatalogLanguage, { preview: string; download: string }> = {
  ro: { preview: "Previzualizare live", download: "Descarcă PDF" },
  es: { preview: "Vista previa en vivo", download: "Descargar PDF" },
  en: { preview: "Live preview", download: "Download PDF" },
  fr: { preview: "Aperçu en direct", download: "Télécharger le PDF" },
  it: { preview: "Anteprima dal vivo", download: "Scarica il PDF" },
  de: { preview: "Live-Vorschau", download: "PDF herunterladen" },
};

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const catalog = await loadSharedCatalog(await createClient(), (await params).token);
  return { title: catalog ? `${catalog.title} · Atelier Rebul` : "Atelier Rebul", robots: { index: false, follow: false } };
}

export default async function SharedCatalogPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const catalog = await loadSharedCatalog(await createClient(), token);
  const fonts = `${catalogSerif.variable} ${catalogSans.variable} ${catalogHeavy.variable}`;
  if (!catalog) {
    return <main className={`hcs-page ${fonts}`}><p className="hcs-missing">This link is no longer valid. Ask for a new one.<br />Acest link nu mai este valid. Cere unul nou.</p></main>;
  }

  const base = `/share/catalog/${encodeURIComponent(token)}`;
  const words = ui[catalog.language];
  const terms = termsOf(catalog);
  const collections = [...catalog.collections].sort((a, b) => a.position - b.position)
    .map(collection => ({ collection, products: catalog.products.filter(product => product.collection_id === collection.id).sort((a, b) => a.position - b.position) }))
    .filter(group => group.products.length > 0);
  const website = catalog.website.trim();

  return (
    <main className={`hcs-page ${fonts}`} lang={catalog.language}>
      <header className="hcs-bar">
        <span className="hcs-badge">{words.preview}</span>
        <a className="hcs-download" href={`${base}/pdf`}>{words.download}</a>
      </header>

      <section className="hcs-cover">
        <img className="hcs-logo" src="/horeca/logo.png" alt="Atelier Rebul" />
        <h1>{catalog.cover_title}</h1>
        {catalog.cover_subtitle && <p>{catalog.cover_subtitle}</p>}
      </section>

      {terms.length > 0 && (
        <section className="hcs-terms">
          <img src="/horeca/ambiance-1.jpg" alt="" />
          <img src="/horeca/ambiance-2.jpg" alt="" />
          <div className="hcs-terms-text">{terms.map((text, index) => <p key={index}>{text}</p>)}</div>
          <img src="/horeca/ambiance-3.jpg" alt="" />
        </section>
      )}

      {collections.map(({ collection, products }) => (
        <section key={collection.id} className="hcs-collection">
          <header>
            {collection.label && <h2>{collection.label.toUpperCase()}</h2>}
            <p className={collection.label ? "" : "hcs-alone"}>{collection.name.toUpperCase()}</p>
          </header>
          <div className="hcs-cards">
            {products.map(product => <Card key={product.id} product={product} catalog={catalog} imageBase={`${base}/image?path=`} />)}
          </div>
        </section>
      ))}

      <footer className="hcs-back">
        <img className="hcs-logo" src="/horeca/logo.png" alt="Atelier Rebul" />
        {website && <a href={/^https?:\/\//i.test(website) ? website : `https://${website}`} target="_blank" rel="noopener noreferrer">{website.toUpperCase()}</a>}
      </footer>
    </main>
  );
}

function Card({ product, catalog, imageBase }: { product: CatalogProduct; catalog: CatalogData; imageBase: string }) {
  const wording = templateWording[catalog.language];
  const currency = product.currency ?? catalog.currency;
  const discount = productDiscount(product, catalog.discount_percent);
  const size = formatSize(product.size_value, product.size_unit, catalog.language);
  return (
    <article className="hcs-card">
      <div className="hcs-photo">{product.image_path && <img src={`${imageBase}${encodeURIComponent(product.image_path)}`} alt={product.name} loading="lazy" />}</div>
      <div className="hcs-card-text">
        <h3>{product.name}</h3>
        <dl>
          <div><dt>{wording.price}</dt><dd className="hcs-price">
            {discount > 0 ? <><s>{formatPrice(product.price, currency)}</s> {formatPrice(discountedPrice(product.price, discount), currency)}</> : formatPrice(product.price, currency)}
          </dd></div>
          {size && <div><dt>{sizeLabel(product.size_unit, catalog.language)}</dt><dd>{size}</dd></div>}
          {product.sku && <div><dt>{wording.code}</dt><dd>{product.sku}</dd></div>}
        </dl>
      </div>
    </article>
  );
}
