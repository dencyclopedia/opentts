// Interface strings of the PDF reader (PdfLoader), one set per page language. English is the
// default; the translated sets live in src/content/pdf-pages.ts. `{n}`, `{pages}`, `{chars}` and
// `{total}` are filled in by the loader.
export interface PdfText {
  choose: string;
  reading: string;
  stays: string;
  error: string;
  from: string;
  to: string;
  skip: string;
  summary: string;
  /** The same for a file with one page. */
  summaryOne: string;
  furniture1: string;
  furnitureN: string;
  blank1: string;
  blankN: string;
  scan: string;
  group: string;
  section: string;
  prev: string;
  next: string;
}

export const PDF_TEXT_EN: PdfText = {
  choose: "Choose a PDF",
  reading: "Reading the file on your device…",
  stays: "The file stays on your device.",
  error: "This file could not be read as a PDF.",
  from: "From page",
  to: "To page",
  skip: "Skip headers, footers and page numbers",
  summary: "{pages} pages · {chars} characters selected",
  summaryOne: "1 page · {chars} characters selected",
  furniture1: " · {n} repeated header or footer line removed",
  furnitureN: " · {n} repeated header or footer lines removed",
  blank1:
    " · {n} page has no text (scanned pages cannot be read: there is no OCR)",
  blankN:
    " · {n} pages have no text (scanned pages cannot be read: there is no OCR)",
  scan: "This PDF has no selectable text. It is probably a scan, and the reader cannot do OCR.",
  group: "Reading section",
  section: "Section {n} of {total}",
  prev: "← Previous",
  next: "Next →",
};
