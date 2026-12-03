import localFont from "next/font/local";

// The catalog's fonts for its web view (the shared link), served from the app like the PDF uses them.
export const catalogSerif = localFont({
  src: [
    { path: "./assets/fonts/EBGaramond_400Regular.ttf", weight: "400" },
    { path: "./assets/fonts/EBGaramond_600SemiBold.ttf", weight: "600" },
  ],
  variable: "--hcs-serif",
  display: "swap",
});

export const catalogSans = localFont({
  src: [
    { path: "./assets/fonts/Archivo_300Light.ttf", weight: "300" },
    { path: "./assets/fonts/Archivo_400Regular.ttf", weight: "400" },
    { path: "./assets/fonts/Archivo_700Bold.ttf", weight: "700" },
  ],
  variable: "--hcs-sans",
  display: "swap",
});

export const catalogHeavy = localFont({
  src: "./assets/fonts/ArchivoBlack_400Regular.ttf",
  variable: "--hcs-heavy",
  display: "swap",
});
