import "server-only";
import type { ImageSource } from "./pdf";

// Makes the catalog PDF light enough to send by email: every picture is scaled down to the size it is
// printed at (never up) and re-encoded as JPEG on white. The pictures in storage stay as uploaded.
// If the image library is unavailable or a picture cannot be read, the original is used: a bigger file,
// never a failed PDF.

type Sharp = (typeof import("sharp"))["default"];
let sharpModule: Promise<Sharp | null> | null = null;
function loadSharp() {
  sharpModule ??= import("sharp").then(module => module.default).catch(error => {
    console.warn("HoReCa PDF: sharp is unavailable, pictures are embedded at full size", error);
    return null;
  });
  return sharpModule;
}

// Longest side in pixels and JPEG quality per use. A product photo is printed in a 97 pt (3.4 cm) box:
// 360 px is about 260 dpi there. The terms-page photos fill a quarter of the page: 1100 px is about 180 dpi.
export const shrinkProfiles = {
  product: { maxSide: 360, quality: 82 },
  ambiance: { maxSide: 1100, quality: 78 },
} as const;

export async function shrinkImage(image: ImageSource, profile: keyof typeof shrinkProfiles): Promise<ImageSource> {
  const sharp = await loadSharp();
  if (!sharp) return image;
  const { maxSide, quality } = shrinkProfiles[profile];
  try {
    const data = await sharp(image.data)
      .rotate() // honour the camera's orientation before resizing
      .resize({ width: maxSide, height: maxSide, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer();
    // Keep the original if it was already smaller (a tiny, well-compressed picture).
    return data.length < image.data.length ? { data, format: "jpg" } : image;
  } catch (error) {
    console.warn("HoReCa PDF: a picture could not be scaled down, using the original", error);
    return image;
  }
}
