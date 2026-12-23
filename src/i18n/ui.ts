// Interface text around the tool on the localized pages (/de/ /es/ /pt/ /fr/): header, footer,
// voice cards, tables. English is the source. German, Spanish, Portuguese and French are DRAFTS
// reviewed by an AI reviewer, not by a native speaker (see data/i18n-review.json).
import type { Locale } from "../site.config";

export interface Ui {
  skip: string;
  menu: string;
  /** "{brand}" is replaced by the site name. */
  homeAria: string;
  nav: {
    voices: string;
    models: string;
    arena: string;
    tools: string;
    languages: string;
    language: string;
    /** Last item of the two shortened menus. */
    allModels: string;
    allLanguages: string;
  };
  /** Link labels by target path (the targets are the same English pages in every language). */
  links: Record<string, string>;
  footer: {
    product: string;
    data: string;
    about: string;
    textToSpeech: string;
    source: string;
    statementStrong: string;
    statementRest: string;
    /** "{brand}" and "{licenses}" are replaced. */
    legal: string;
    licenses: string;
  };
  adFallback: string;
  /** "{label}" is replaced by the tool label. */
  noscript: string;
  voice: {
    commercial: string;
    nonCommercial: string;
    noClip: string;
    /** "{n}" is replaced. */
    languages: string;
    /** "{grade}" is replaced. */
    grade: string;
    wpm: string;
    female: string;
    male: string;
    accents: Record<string, string>;
  };
  fastest: {
    title: string;
    note: string;
    caption: string;
    model: string;
    firstAudio: string;
  };
  noRows: string;
}

const EN: Ui = {
  skip: "Skip to content",
  menu: "Menu",
  homeAria: "{brand} home",
  nav: {
    voices: "Voices",
    allModels: "All models compared",
    allLanguages: "All languages",
    models: "Models",
    arena: "Arena",
    tools: "Tools",
    languages: "Languages",
    language: "Language",
  },
  links: {},
  footer: {
    product: "Product",
    data: "Data",
    about: "About",
    textToSpeech: "Text to speech",
    source: "Source code (GPL-3.0)",
    statementStrong: "Runs on your device.",
    statementRest:
      "The text you type and the audio you make are never uploaded by us.",
    legal:
      "{brand} is free software under the GNU GPL v3. Models and voices keep their own licenses: see {licenses}.",
    licenses: "licenses",
  },
  adFallback: "Runs on your device. Nothing you type is uploaded by us.",
  noscript: "{label}: JavaScript is required.",
  voice: {
    commercial: "Commercial use OK",
    nonCommercial: "Non-commercial",
    noClip: "No pre-rendered clip.",
    languages: "{n} languages",
    grade: "grade {grade} (author's)",
    wpm: "wpm",
    female: "Female",
    male: "Male",
    accents: {},
  },
  fastest: {
    title: "Fastest to first audio (measured)",
    note: "Ratings start after 200 votes per model pair in a language. Until then, only measured speed is shown.",
    caption: "Fastest models to first audio, measured",
    model: "Model",
    firstAudio: "First audio (s)",
  },
  noRows: "No rows match.",
};

const DE: Ui = {
  skip: "Zum Inhalt springen",
  menu: "Menü",
  homeAria: "{brand}, Startseite",
  nav: {
    voices: "Stimmen",
    allModels: "Alle Modelle im Vergleich",
    allLanguages: "Alle Sprachen",
    models: "Modelle",
    arena: "Arena",
    tools: "Werkzeuge",
    languages: "Nach Sprache",
    language: "Sprache",
  },
  links: {
    "/robot-voice-generator/": "Roboterstimme",
    "/read-pdf-aloud/": "PDF vorlesen",
    "/pronunciation/": "Aussprache",
    "/audiobook-maker/": "Hörbuch erstellen",
    "/voice-over-generator/": "Voice-over",
    "/spanish-text-to-speech/": "Spanisch",
    "/japanese-text-to-speech/": "Japanisch",
    "/chinese-text-to-speech/": "Chinesisch",
    "/french-text-to-speech/": "Französisch",
    "/hindi-text-to-speech/": "Hindi",
    "/korean-text-to-speech/": "Koreanisch",
    "/arabic-text-to-speech/": "Arabisch",
    "/italian-text-to-speech/": "Italienisch",
    "/german-text-to-speech/": "Deutsch",
    "/portuguese-text-to-speech/": "Portugiesisch",
    "/russian-text-to-speech/": "Russisch",
    "/arena/": "Arena",
    "/licenses/": "Lizenzen",
    "/methodology/": "Methodik",
    "/about/": "Über uns",
    "/privacy/": "Datenschutz",
    "/terms/": "Nutzungsbedingungen",
    "/sponsor/": "Sponsoring",
  },
  footer: {
    product: "Produkt",
    data: "Daten",
    about: "Über uns",
    textToSpeech: "Text zu Sprache",
    source: "Quellcode (GPL-3.0)",
    statementStrong: "Läuft auf Ihrem Gerät.",
    statementRest:
      "Der Text, den Sie eingeben, und das Audio, das Sie erzeugen, werden von uns nie hochgeladen.",
    legal:
      "{brand} ist freie Software unter der GNU GPL v3. Modelle und Stimmen behalten ihre eigenen Lizenzen: siehe {licenses}.",
    licenses: "Lizenzen",
  },
  adFallback:
    "Läuft auf Ihrem Gerät. Was Sie eingeben, wird von uns nicht hochgeladen.",
  noscript: "{label}: JavaScript ist erforderlich.",
  voice: {
    commercial: "Kommerzielle Nutzung erlaubt",
    nonCommercial: "Nicht kommerziell",
    noClip: "Kein Hörbeispiel vorhanden.",
    languages: "{n} Sprachen",
    grade: "Note {grade} (Angabe der Autoren)",
    wpm: "Wörter/Min.",
    female: "Weiblich",
    male: "Männlich",
    accents: {
      American: "amerikanisch",
      British: "britisch",
      Brazilian: "brasilianisch",
    },
  },
  fastest: {
    title: "Am schnellsten bis zum ersten Ton (gemessen)",
    note: "Die Rangliste startet nach 200 abgegebenen Stimmen pro Modellpaar in einer Sprache. Bis dahin wird nur die gemessene Geschwindigkeit gezeigt.",
    caption: "Schnellste Modelle bis zum ersten Ton, gemessen",
    model: "Modell",
    firstAudio: "Erster Ton (s)",
  },
  noRows: "Keine passenden Zeilen.",
};

const ES: Ui = {
  skip: "Saltar al contenido",
  menu: "Menú",
  homeAria: "{brand}, inicio",
  nav: {
    voices: "Voces",
    allModels: "Comparar todos los modelos",
    allLanguages: "Todos los idiomas",
    models: "Modelos",
    arena: "Arena",
    tools: "Herramientas",
    languages: "Por idioma",
    language: "Idioma",
  },
  links: {
    "/robot-voice-generator/": "Generador de voz robótica",
    "/read-pdf-aloud/": "Leer PDF en voz alta",
    "/pronunciation/": "Pronunciación",
    "/audiobook-maker/": "Creador de audiolibros",
    "/voice-over-generator/": "Locución",
    "/spanish-text-to-speech/": "Español",
    "/japanese-text-to-speech/": "Japonés",
    "/chinese-text-to-speech/": "Chino",
    "/french-text-to-speech/": "Francés",
    "/hindi-text-to-speech/": "Hindi",
    "/korean-text-to-speech/": "Coreano",
    "/arabic-text-to-speech/": "Árabe",
    "/italian-text-to-speech/": "Italiano",
    "/german-text-to-speech/": "Alemán",
    "/portuguese-text-to-speech/": "Portugués",
    "/russian-text-to-speech/": "Ruso",
    "/arena/": "Arena",
    "/licenses/": "Licencias",
    "/methodology/": "Metodología",
    "/about/": "Acerca de",
    "/privacy/": "Privacidad",
    "/terms/": "Términos",
    "/sponsor/": "Patrocinio",
  },
  footer: {
    product: "Producto",
    data: "Datos",
    about: "Acerca de",
    textToSpeech: "Texto a voz",
    source: "Código fuente (GPL-3.0)",
    statementStrong: "Se ejecuta en tu dispositivo.",
    statementRest:
      "El texto que escribes y el audio que generas nunca los subimos nosotros.",
    legal:
      "{brand} es software libre bajo la GNU GPL v3. Los modelos y las voces conservan sus propias licencias: consulta las {licenses}.",
    licenses: "licencias",
  },
  adFallback:
    "Se ejecuta en tu dispositivo. Lo que escribes no lo subimos nosotros.",
  noscript: "{label}: se necesita JavaScript.",
  voice: {
    commercial: "Uso comercial permitido",
    nonCommercial: "No comercial",
    noClip: "Sin muestra de audio.",
    languages: "{n} idiomas",
    grade: "nota {grade} (según el autor)",
    wpm: "palabras/min",
    female: "Femenina",
    male: "Masculina",
    accents: {
      American: "estadounidense",
      British: "británico",
      Brazilian: "brasileño",
    },
  },
  fastest: {
    title: "Los más rápidos hasta el primer audio (medido)",
    note: "La clasificación empieza tras 200 votos por par de modelos en un idioma. Hasta entonces solo se muestra la velocidad medida.",
    caption: "Modelos más rápidos hasta el primer audio, medido",
    model: "Modelo",
    firstAudio: "Primer audio (s)",
  },
  noRows: "Ninguna fila coincide.",
};

const PT: Ui = {
  skip: "Ir para o conteúdo",
  menu: "Menu",
  homeAria: "{brand}, página inicial",
  nav: {
    voices: "Vozes",
    allModels: "Comparar todos os modelos",
    allLanguages: "Todos os idiomas",
    models: "Modelos",
    arena: "Arena",
    tools: "Ferramentas",
    languages: "Por idioma",
    language: "Idioma",
  },
  links: {
    "/robot-voice-generator/": "Voz de robô",
    "/read-pdf-aloud/": "Ler PDF em voz alta",
    "/pronunciation/": "Pronúncia",
    "/audiobook-maker/": "Criador de audiolivros",
    "/voice-over-generator/": "Locução",
    "/spanish-text-to-speech/": "Espanhol",
    "/japanese-text-to-speech/": "Japonês",
    "/chinese-text-to-speech/": "Chinês",
    "/french-text-to-speech/": "Francês",
    "/hindi-text-to-speech/": "Hindi",
    "/korean-text-to-speech/": "Coreano",
    "/arabic-text-to-speech/": "Árabe",
    "/italian-text-to-speech/": "Italiano",
    "/german-text-to-speech/": "Alemão",
    "/portuguese-text-to-speech/": "Português",
    "/russian-text-to-speech/": "Russo",
    "/arena/": "Arena",
    "/licenses/": "Licenças",
    "/methodology/": "Metodologia",
    "/about/": "Sobre",
    "/privacy/": "Privacidade",
    "/terms/": "Termos",
    "/sponsor/": "Patrocínio",
  },
  footer: {
    product: "Produto",
    data: "Dados",
    about: "Sobre",
    textToSpeech: "Texto para voz",
    source: "Código-fonte (GPL-3.0)",
    statementStrong: "Roda no seu dispositivo.",
    statementRest:
      "O texto que você digita e o áudio que você gera nunca são enviados por nós.",
    legal:
      "{brand} é software livre sob a GNU GPL v3. Modelos e vozes mantêm as próprias licenças: veja as {licenses}.",
    licenses: "licenças",
  },
  adFallback:
    "Roda no seu dispositivo. O que você digita não é enviado por nós.",
  noscript: "{label}: é preciso ativar o JavaScript.",
  voice: {
    commercial: "Uso comercial permitido",
    nonCommercial: "Não comercial",
    noClip: "Sem amostra de áudio.",
    languages: "{n} idiomas",
    grade: "nota {grade} (segundo o autor)",
    wpm: "palavras/min",
    female: "Feminina",
    male: "Masculina",
    accents: {
      American: "americano",
      British: "britânico",
      Brazilian: "brasileiro",
    },
  },
  fastest: {
    title: "Mais rápidos até o primeiro áudio (medido)",
    note: "A classificação começa após 200 votos por par de modelos em um idioma. Até lá, só a velocidade medida é mostrada.",
    caption: "Modelos mais rápidos até o primeiro áudio, medido",
    model: "Modelo",
    firstAudio: "Primeiro áudio (s)",
  },
  noRows: "Nenhuma linha corresponde.",
};

const FR: Ui = {
  skip: "Aller au contenu",
  menu: "Menu",
  homeAria: "{brand}, accueil",
  nav: {
    voices: "Voix",
    allModels: "Comparer tous les modèles",
    allLanguages: "Toutes les langues",
    models: "Modèles",
    arena: "Arène",
    tools: "Outils",
    languages: "Par langue",
    language: "Langue",
  },
  links: {
    "/robot-voice-generator/": "Générateur de voix robot",
    "/read-pdf-aloud/": "Lire un PDF à voix haute",
    "/pronunciation/": "Prononciation",
    "/audiobook-maker/": "Créateur de livres audio",
    "/voice-over-generator/": "Voix off",
    "/spanish-text-to-speech/": "Espagnol",
    "/japanese-text-to-speech/": "Japonais",
    "/chinese-text-to-speech/": "Chinois",
    "/french-text-to-speech/": "Français",
    "/hindi-text-to-speech/": "Hindi",
    "/korean-text-to-speech/": "Coréen",
    "/arabic-text-to-speech/": "Arabe",
    "/italian-text-to-speech/": "Italien",
    "/german-text-to-speech/": "Allemand",
    "/portuguese-text-to-speech/": "Portugais",
    "/russian-text-to-speech/": "Russe",
    "/arena/": "Arène",
    "/licenses/": "Licences",
    "/methodology/": "Méthodologie",
    "/about/": "À propos",
    "/privacy/": "Confidentialité",
    "/terms/": "Conditions",
    "/sponsor/": "Sponsoring",
  },
  footer: {
    product: "Produit",
    data: "Données",
    about: "À propos",
    textToSpeech: "Synthèse vocale",
    source: "Code source (GPL-3.0)",
    statementStrong: "Fonctionne sur votre appareil.",
    statementRest:
      "Nous n’envoyons jamais le texte que vous saisissez ni l’audio que vous produisez.",
    legal:
      "{brand} est un logiciel libre sous GNU GPL v3. Les modèles et les voix gardent leurs propres licences : voir les {licenses}.",
    licenses: "licences",
  },
  adFallback:
    "Fonctionne sur votre appareil. Nous n’envoyons pas ce que vous saisissez.",
  noscript: "{label} : JavaScript est requis.",
  voice: {
    commercial: "Usage commercial autorisé",
    nonCommercial: "Non commercial",
    noClip: "Pas d’extrait audio.",
    languages: "{n} langues",
    grade: "note {grade} (selon l’auteur)",
    wpm: "mots/min",
    female: "Féminine",
    male: "Masculine",
    accents: {
      American: "américain",
      British: "britannique",
      Brazilian: "brésilien",
    },
  },
  fastest: {
    title: "Les plus rapides jusqu’au premier son (mesuré)",
    note: "Les classements démarrent après 200 votes par paire de modèles dans une langue. D’ici là, seule la vitesse mesurée est affichée.",
    caption: "Modèles les plus rapides jusqu’au premier son, mesuré",
    model: "Modèle",
    firstAudio: "Premier son (s)",
  },
  noRows: "Aucune ligne ne correspond.",
};

const UI: Record<Locale, Ui> = {
  en: EN,
  de: DE,
  es: ES,
  pt: PT,
  fr: FR,
};

/** The strings for a page language; anything unknown falls back to English. */
export function ui(lang: string | undefined): Ui {
  return UI[(lang as Locale) in UI ? (lang as Locale) : "en"];
}

/** A link label in the page language, falling back to the English label. */
export function linkLabel(u: Ui, href: string, fallback: string): string {
  return u.links[href] ?? fallback;
}

/** "Female 1" / "male" in the page language; persona descriptions stay as written. */
export function genderLabel(u: Ui, published: string): string {
  const m = /^(f|female|m|male)(\s+\d+)?$/i.exec(published.trim());
  if (!m) return published;
  const female = m[1]!.toLowerCase().startsWith("f");
  return (female ? u.voice.female : u.voice.male) + (m[2] ?? "");
}
