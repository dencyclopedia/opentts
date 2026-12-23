// The Read-PDF-aloud page in German, Spanish, Portuguese and French (SITE-PLAN.md §2: the tool
// pages with measured demand in those languages; keyword data in STATUS.md, 2026-12-14). The
// English page is src/pages/read-pdf-aloud.astro. Copy is written by the assistant and is not
// reviewed by a native speaker (data/i18n-review.json). Facts only: no invented FAQs or numbers.
import { SITE_NAME as B } from "../site.config";
import type { Locale } from "../site.config";
import type { PdfText } from "../islands/tasks/pdf-text";

export interface PdfPageCopy {
  path: string;
  meta: { title: string; description: string; h1: string };
  lead: string;
  steps: string[];
  faq: { q: string; a: string }[];
  /** Section headings and small texts around the tool. */
  frame: {
    how: string;
    faqTitle: string;
    more: string;
    home: string;
    railTitle: string;
    railText: string;
    toolLabel: string;
    draftNote: string;
  };
  loader: PdfText;
}

export type PdfLocale = Exclude<Locale, "en">;

/** The English page every translation points back to. */
export const PDF_EN_PATH = "/read-pdf-aloud/";

export const PDF_PAGES: Record<PdfLocale, PdfPageCopy> = {
  de: {
    path: "/de/pdf-vorlesen-lassen/",
    meta: {
      title: `PDF vorlesen lassen – kostenlos, privat, MP3 · ${B}`,
      description:
        "PDF vorlesen lassen mit natürlichen KI-Stimmen: Datei öffnen, Seiten wählen, Kopf- und Fußzeilen überspringen, als MP3 speichern. Die Datei bleibt auf Ihrem Gerät.",
      h1: "PDF vorlesen lassen – kostenlos im Browser",
    },
    lead: "PDF öffnen, Kopf- und Fußzeilen überspringen und mit hervorgehobenem Satz zuhören. Die Datei bleibt auf Ihrem Gerät.",
    steps: [
      "Wählen Sie eine PDF-Datei und die gewünschten Seiten.",
      "Klicken Sie auf Vorlesen: Der aktuelle Satz wird hervorgehoben.",
      "Lange Dokumente sind kein Problem: Sie werden Stück für Stück auf Ihrem Gerät erzeugt, und das Audio können Sie danach herunterladen.",
    ],
    faq: [
      {
        q: "Wird meine PDF-Datei hochgeladen?",
        a: "Nicht von uns. Die Datei wird in Ihrem Browser geöffnet und gelesen, und die Sprache wird auf Ihrem Gerät erzeugt.",
      },
      {
        q: "Kann es gescannte PDFs vorlesen?",
        a: "Nein. Ein Scan ist ein Bild, und der Reader hat keine Texterkennung (OCR): Er liest nur Text, der in der Datei steht.",
      },
    ],
    frame: {
      how: "So funktioniert es",
      faqTitle: "Fragen",
      more: "Weitere Werkzeuge",
      home: "Text vorlesen lassen",
      railTitle: "Nichts verlässt Ihr Gerät",
      railText:
        "Die Sprache entsteht in Ihrem Browser. Was Sie eingeben oder laden, wird von uns nicht hochgeladen.",
      toolLabel: "Werkzeug zum Vorlesen",
      draftNote:
        "Entwurf: Übersetzung noch nicht von einem Muttersprachler geprüft.",
    },
    loader: {
      choose: "PDF auswählen",
      reading: "Datei wird auf Ihrem Gerät gelesen…",
      stays: "Die Datei bleibt auf Ihrem Gerät.",
      error: "Diese Datei konnte nicht als PDF gelesen werden.",
      from: "Von Seite",
      to: "Bis Seite",
      skip: "Kopf- und Fußzeilen und Seitenzahlen überspringen",
      summary: "{pages} Seiten · {chars} Zeichen ausgewählt",
      summaryOne: "1 Seite · {chars} Zeichen ausgewählt",
      furniture1: " · {n} wiederholte Kopf- oder Fußzeile entfernt",
      furnitureN: " · {n} wiederholte Kopf- oder Fußzeilen entfernt",
      blank1:
        " · {n} Seite ohne Text (gescannte Seiten können nicht gelesen werden: es gibt keine OCR)",
      blankN:
        " · {n} Seiten ohne Text (gescannte Seiten können nicht gelesen werden: es gibt keine OCR)",
      scan: "Diese PDF enthält keinen auswählbaren Text. Wahrscheinlich ist sie ein Scan, und der Reader kann keine OCR.",
      group: "Leseabschnitt",
      section: "Abschnitt {n} von {total}",
      prev: "← Zurück",
      next: "Weiter →",
    },
  },
  es: {
    path: "/es/leer-pdf-en-voz-alta/",
    meta: {
      title: `Leer PDF en voz alta – gratis, privado, MP3 · ${B}`,
      description:
        "Leer PDF en voz alta con voces de IA naturales: elige las páginas, omite encabezados y pies de página y guarda el audio en MP3. El archivo se queda en tu dispositivo.",
      h1: "Leer PDF en voz alta, gratis y en tu navegador",
    },
    lead: "Abre un PDF, omite encabezados y pies de página y escucha con la frase resaltada. El archivo se queda en tu dispositivo.",
    steps: [
      "Elige un PDF y las páginas que quieres.",
      "Pulsa Leer: la frase actual aparece resaltada.",
      "Los documentos largos no son un problema: se generan por partes en tu dispositivo y puedes descargar el audio al terminar.",
    ],
    faq: [
      {
        q: "¿Se sube mi PDF?",
        a: "No por nosotros. El archivo se abre y se lee en tu navegador, y la voz se genera en tu dispositivo.",
      },
      {
        q: "¿Puede leer PDF escaneados?",
        a: "No. Un escaneo es una imagen y el lector no tiene OCR: solo lee el texto que hay en el archivo.",
      },
    ],
    frame: {
      how: "Cómo funciona",
      faqTitle: "Preguntas",
      more: "Más herramientas",
      home: "Texto a voz",
      railTitle: "Nada sale de tu dispositivo",
      railText:
        "La voz se genera en tu navegador. Lo que escribes o cargas no lo subimos nosotros.",
      toolLabel: "Herramienta de texto a voz",
      draftNote: "Borrador: traducción aún sin revisar por un hablante nativo.",
    },
    loader: {
      choose: "Elegir un PDF",
      reading: "Leyendo el archivo en tu dispositivo…",
      stays: "El archivo se queda en tu dispositivo.",
      error: "No se pudo leer este archivo como PDF.",
      from: "Desde la página",
      to: "Hasta la página",
      skip: "Omitir encabezados, pies de página y números de página",
      summary: "{pages} páginas · {chars} caracteres seleccionados",
      summaryOne: "1 página · {chars} caracteres seleccionados",
      furniture1: " · {n} línea repetida de encabezado o pie eliminada",
      furnitureN: " · {n} líneas repetidas de encabezado o pie eliminadas",
      blank1:
        " · {n} página sin texto (las páginas escaneadas no se pueden leer: no hay OCR)",
      blankN:
        " · {n} páginas sin texto (las páginas escaneadas no se pueden leer: no hay OCR)",
      scan: "Este PDF no tiene texto seleccionable. Probablemente es un escaneo y el lector no tiene OCR.",
      group: "Sección de lectura",
      section: "Sección {n} de {total}",
      prev: "← Anterior",
      next: "Siguiente →",
    },
  },
  pt: {
    path: "/pt/ler-pdf-em-voz-alta/",
    meta: {
      title: `Ler PDF em voz alta – grátis, privado, MP3 · ${B}`,
      description:
        "Ler PDF em voz alta com vozes de IA naturais: abra o arquivo, escolha as páginas, pule cabeçalhos e rodapés e baixe o áudio em MP3. O arquivo fica no seu dispositivo.",
      h1: "Ler PDF em voz alta, grátis e no navegador",
    },
    lead: "Abra um PDF, pule cabeçalhos e rodapés e ouça com a frase destacada. O arquivo fica no seu dispositivo.",
    steps: [
      "Escolha um PDF e as páginas que você quer.",
      "Clique em Ler: a frase atual fica destacada.",
      "Documentos longos não são problema: são gerados em partes no seu dispositivo, e você pode baixar o áudio quando terminar.",
    ],
    faq: [
      {
        q: "Meu PDF é enviado?",
        a: "Não por nós. O arquivo é aberto e lido no seu navegador, e a voz é gerada no seu dispositivo.",
      },
      {
        q: "Ele lê PDFs escaneados?",
        a: "Não. Um escaneamento é uma imagem e o leitor não tem OCR: ele só lê o texto que está no arquivo.",
      },
    ],
    frame: {
      how: "Como funciona",
      faqTitle: "Perguntas",
      more: "Mais ferramentas",
      home: "Texto para voz",
      railTitle: "Nada sai do seu dispositivo",
      railText:
        "A voz é gerada no seu navegador. O que você digita ou carrega não é enviado por nós.",
      toolLabel: "Ferramenta de texto para voz",
      draftNote: "Rascunho: tradução ainda não revisada por um falante nativo.",
    },
    loader: {
      choose: "Escolher um PDF",
      reading: "Lendo o arquivo no seu dispositivo…",
      stays: "O arquivo fica no seu dispositivo.",
      error: "Não foi possível ler este arquivo como PDF.",
      from: "Da página",
      to: "Até a página",
      skip: "Pular cabeçalhos, rodapés e números de página",
      summary: "{pages} páginas · {chars} caracteres selecionados",
      summaryOne: "1 página · {chars} caracteres selecionados",
      furniture1: " · {n} linha repetida de cabeçalho ou rodapé removida",
      furnitureN: " · {n} linhas repetidas de cabeçalho ou rodapé removidas",
      blank1:
        " · {n} página sem texto (páginas escaneadas não podem ser lidas: não há OCR)",
      blankN:
        " · {n} páginas sem texto (páginas escaneadas não podem ser lidas: não há OCR)",
      scan: "Este PDF não tem texto selecionável. Provavelmente é um escaneamento, e o leitor não tem OCR.",
      group: "Seção de leitura",
      section: "Seção {n} de {total}",
      prev: "← Anterior",
      next: "Próxima →",
    },
  },
  fr: {
    path: "/fr/pdf-en-audio/",
    meta: {
      title: `PDF en audio – lire un PDF à voix haute, gratuit · ${B}`,
      description:
        "PDF en audio avec des voix IA naturelles : choisissez les pages, ignorez en-têtes et pieds de page, téléchargez en MP3. Le fichier reste sur votre appareil.",
      h1: "PDF en audio : lire un PDF à voix haute, gratuit",
    },
    lead: "Ouvrez un PDF, ignorez les en-têtes et pieds de page et écoutez avec la phrase surlignée. Le fichier reste sur votre appareil.",
    steps: [
      "Choisissez un PDF et les pages voulues.",
      "Cliquez sur Lire : la phrase en cours est surlignée.",
      "Les longs documents ne posent pas de problème : ils sont générés par morceaux sur votre appareil, et vous pouvez télécharger l’audio à la fin.",
    ],
    faq: [
      {
        q: "Mon PDF est-il envoyé ?",
        a: "Pas par nous. Le fichier est ouvert et lu dans votre navigateur, et la voix est générée sur votre appareil.",
      },
      {
        q: "Peut-il lire des PDF numérisés ?",
        a: "Non. Un scan est une image et le lecteur n’a pas d’OCR : il ne lit que le texte présent dans le fichier.",
      },
    ],
    frame: {
      how: "Comment ça marche",
      faqTitle: "Questions",
      more: "Plus d’outils",
      home: "Synthèse vocale",
      railTitle: "Rien ne quitte votre appareil",
      railText:
        "La voix est générée dans votre navigateur. Ce que vous saisissez ou chargez n’est pas envoyé par nous.",
      toolLabel: "Outil de synthèse vocale",
      draftNote:
        "Brouillon : traduction pas encore relue par un locuteur natif.",
    },
    loader: {
      choose: "Choisir un PDF",
      reading: "Lecture du fichier sur votre appareil…",
      stays: "Le fichier reste sur votre appareil.",
      error: "Ce fichier n’a pas pu être lu comme un PDF.",
      from: "De la page",
      to: "À la page",
      skip: "Ignorer en-têtes, pieds de page et numéros de page",
      summary: "{pages} pages · {chars} caractères sélectionnés",
      summaryOne: "1 page · {chars} caractères sélectionnés",
      furniture1: " · {n} ligne répétée d’en-tête ou de pied de page retirée",
      furnitureN:
        " · {n} lignes répétées d’en-tête ou de pied de page retirées",
      blank1:
        " · {n} page sans texte (les pages numérisées ne peuvent pas être lues : pas d’OCR)",
      blankN:
        " · {n} pages sans texte (les pages numérisées ne peuvent pas être lues : pas d’OCR)",
      scan: "Ce PDF ne contient pas de texte sélectionnable. C’est probablement un scan, et le lecteur n’a pas d’OCR.",
      group: "Section de lecture",
      section: "Section {n} sur {total}",
      prev: "← Précédent",
      next: "Suivant →",
    },
  },
};

/** Equivalent pages of the PDF tool in every language, English first. */
export const pdfAlternates = (): { lang: Locale; path: string }[] => [
  { lang: "en", path: PDF_EN_PATH },
  ...(Object.entries(PDF_PAGES) as [PdfLocale, PdfPageCopy][]).map(
    ([lang, p]) => ({ lang, path: p.path }),
  ),
];
