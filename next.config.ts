import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The HoReCa catalog PDF reads its fonts, logo and seed photos from disk at run time; make sure the
  // deployment bundles them with the two routes that use them. pdfkit also loads its built-in fonts
  // through the "#standard-fonts" import map, which file tracing cannot follow.
  outputFileTracingIncludes: {
    // sharp (pictures scaled down so the PDF fits in an email) loads libvips as a native library, which file
    // tracing does not follow either: on Vercel's Linux build these are the packages npm installs.
    "/catalogs/\\[id\\]/pdf": ["./lib/horeca/assets/**/*", "./node_modules/pdfkit/js/standard-fonts/**/*", "./node_modules/pdfkit/package.json",
      "./node_modules/@img/sharp-linux*/**/*", "./node_modules/@img/sharp-libvips-linux*/**/*"],
    "/catalogs/image": ["./lib/horeca/assets/seed/**/*"],
    // The catalog shared by link: same PDF and photos as above.
    "/share/catalog/\\[token\\]/pdf": ["./lib/horeca/assets/**/*", "./node_modules/pdfkit/js/standard-fonts/**/*", "./node_modules/pdfkit/package.json",
      "./node_modules/@img/sharp-linux*/**/*", "./node_modules/@img/sharp-libvips-linux*/**/*"],
    "/share/catalog/\\[token\\]/image": ["./lib/horeca/assets/seed/**/*", "./node_modules/@img/sharp-linux*/**/*", "./node_modules/@img/sharp-libvips-linux*/**/*"],
    // The downloadable voucher image uses the catalog's EB Garamond fonts.
    "/api/public/vouchers/\\[slug\\]/image": ["./lib/horeca/assets/fonts/EBGaramond_*.ttf"],
  },
};

export default nextConfig;
