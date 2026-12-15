import { readFile } from "node:fs/promises";
import { PDFiumLibrary } from "@hyzyla/pdfium";
import sharp from "sharp";

export async function withPdfium(use) {
  const library = await PDFiumLibrary.init();
  try {
    return await use(library);
  } finally {
    library.destroy();
  }
}

export async function withPdf(library, path, use) {
  const pdf = await library.loadDocument(await readFile(path));
  try {
    return await use(pdf);
  } finally {
    pdf.destroy();
  }
}

export async function pagePng(pdf, number, scale, crop) {
  const page = pdf.getPage(number - 1);
  try {
    const { originalWidth, originalHeight } = page.getOriginalSize();
    const width = Math.ceil(originalWidth * scale);
    const height = Math.ceil(originalHeight * scale);
    if (width <= 0 || height <= 0 || width * height > 32_000_000) {
      throw new Error(`PDF page ${number} exceeds the supported render dimensions (${width} × ${height}).`);
    }
    const image = await page.render({ width, height, render: "bitmap" });
    const bitmap = sharp(image.data, { raw: { width: image.width, height: image.height, channels: 4 } });
    if (crop) bitmap.extract(crop);
    return await bitmap.removeAlpha().png({ compressionLevel: 6 }).toBuffer();
  } finally {
    page.close();
  }
}
