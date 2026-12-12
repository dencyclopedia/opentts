// UI strings for the five tool pages (docs/SEO.md §6). German, Spanish, Portuguese and French are
// DRAFTS: a native reviewer must approve them before launch (docs/BUILD.md step 20).
import type { Locale } from "../site.config";

export interface Strings {
  /** Title, description, H1 (the {Brand} suffix is added by the caller). */
  title: string;
  description: string;
  h1: string;
  sub: string;
  privacyLine: string;
  toolLabel: string;
  proofTitle: string;
  proofVoices: string;
  proofLanguages: string;
  proofModels: string;
  proofNote: string;
  voicesTitle: string;
  voicesAll: string;
  howTitle: string;
  how: [string, string, string];
  arenaTitle: string;
  arenaText: string;
  arenaCta: string;
  toolsTitle: string;
  tools: { href: string; name: string; text: string }[];
  languagesTitle: string;
  languagesText: string;
  coverageTitle: string;
  coverageText: string;
  noVoices: string;
  faqTitle: string;
  faq: { q: string; a: string }[];
  switchTitle: string;
  railTitle: string;
  railText: string;
  draftNote: string;
}

const TOOLS_EN = [
  {
    href: "/robot-voice-generator/",
    name: "Robot voice generator",
    text: "Pitch, speed and effects on a tiny formant voice.",
  },
  {
    href: "/read-pdf-aloud/",
    name: "Read PDF aloud",
    text: "Open a PDF and follow the highlighted text.",
  },
  {
    href: "/pronunciation/",
    name: "Pronunciation",
    text: "Hear a word slowly, with its IPA phonemes.",
  },
  {
    href: "/audiobook-maker/",
    name: "Audiobook maker",
    text: "EPUB or long text to one MP3 per chapter.",
  },
  {
    href: "/voice-over-generator/",
    name: "Voice-over generator",
    text: "Lines, voices and pauses on a timeline.",
  },
];

export const STRINGS: Record<Locale, Strings> = {
  en: {
    title: "",
    description: "",
    h1: "Free text to speech, right in your browser",
    sub: "Natural voices that run on your device. No sign-up, no upload by us, no daily limit.",
    privacyLine: "Runs on your device. Your text is never uploaded by us.",
    toolLabel: "Text to speech tool",
    proofTitle: "What is here",
    proofVoices: "voices",
    proofLanguages: "languages",
    proofModels: "open models",
    proofNote: "Counted from the voice registry at build time.",
    voicesTitle: "Meet the voices",
    voicesAll: "See all voices",
    howTitle: "How it works",
    how: [
      "Pick a voice",
      "It gets ready once and your browser remembers it",
      "Speech is made on your device",
    ],
    arenaTitle: "Which voice sounds best?",
    arenaText:
      "Vote in blind battles between voices and see how the models compare on speed and accuracy.",
    arenaCta: "Open the arena",
    toolsTitle: "More tools",
    tools: TOOLS_EN,
    languagesTitle: "Languages",
    languagesText: "Languages with voices in the registry:",
    coverageTitle: "",
    coverageText: "",
    noVoices: "",
    faqTitle: "Questions",
    faq: [
      {
        q: "Is it really free and unlimited?",
        a: "Yes: no sign-up and no account. There is no fixed text limit: long texts are generated piece by piece on your device, and how long that takes depends on your device.",
      },
      {
        q: "Is my text uploaded?",
        a: "Not by us. The speech is made in your browser, so the text and the audio stay on your device.",
      },
      {
        q: "Can I download MP3?",
        a: "Yes, as MP3 or WAV.",
      },
    ],
    switchTitle: "Other languages",
    railTitle: "Your device",
    railText:
      "The page picks WebGPU when your browser has it and falls back to the CPU otherwise.",
    draftNote: "",
  },
  de: {
    title: "Text vorlesen lassen – kostenlos, ohne Anmeldung",
    description:
      "Text vorlesen lassen mit KI-Stimmen direkt im Browser: kostenlos, ohne Anmeldung, ohne Tageslimit, Download als MP3. Ihr Text wird von uns nicht hochgeladen.",
    h1: "Text vorlesen lassen – kostenlos im Browser",
    sub: "Natürliche Stimmen, die auf Ihrem Gerät laufen. Keine Anmeldung, kein Upload durch uns, kein Tageslimit.",
    privacyLine:
      "Läuft auf Ihrem Gerät. Ihr Text wird von uns nie hochgeladen.",
    toolLabel: "Werkzeug zum Vorlesen",
    proofTitle: "Was es hier gibt",
    proofVoices: "Stimmen",
    proofLanguages: "Sprachen",
    proofModels: "offene Modelle",
    proofNote: "Beim Erstellen der Seite aus dem Stimmenregister gezählt.",
    voicesTitle: "Die Stimmen",
    voicesAll: "Alle Stimmen ansehen",
    howTitle: "So funktioniert es",
    how: [
      "Stimme wählen",
      "Die Stimme wird einmal vorbereitet, und Ihr Browser merkt sie sich",
      "Die Sprachausgabe entsteht auf Ihrem Gerät",
    ],
    arenaTitle: "Welche Stimme klingt am besten?",
    arenaText:
      "Stimmen Sie in Blindvergleichen ab und sehen Sie, wie die Modelle bei Tempo und Genauigkeit abschneiden.",
    arenaCta: "Zur Arena",
    toolsTitle: "Weitere Werkzeuge",
    tools: [
      {
        href: "/robot-voice-generator/",
        name: "Roboterstimme",
        text: "Tonhöhe, Tempo und Effekte (englische Seite).",
      },
      {
        href: "/read-pdf-aloud/",
        name: "PDF vorlesen",
        text: "PDF öffnen und dem markierten Text folgen (englische Seite).",
      },
      {
        href: "/pronunciation/",
        name: "Aussprache",
        text: "Ein Wort langsam hören, mit IPA (englische Seite).",
      },
      {
        href: "/audiobook-maker/",
        name: "Hörbuch erstellen",
        text: "EPUB oder langer Text als MP3 je Kapitel (englische Seite).",
      },
      {
        href: "/voice-over-generator/",
        name: "Voice-over",
        text: "Zeilen, Stimmen und Pausen auf einer Zeitleiste (englische Seite).",
      },
    ],
    languagesTitle: "Sprachen",
    languagesText: "Sprachen mit Stimmen im Register:",
    coverageTitle: "Deutsch im Überblick",
    coverageText: "Stimmen, die Deutsch sprechen, nach Modell:",
    noVoices:
      "Für diese Sprache gibt es noch keine Stimme, die unseren Test bestanden hat.",
    faqTitle: "Fragen",
    faq: [
      {
        q: "Ist es wirklich kostenlos und unbegrenzt?",
        a: "Ja: keine Anmeldung und kein Konto. Es gibt keine feste Textgrenze: Lange Texte werden Stück für Stück auf Ihrem Gerät erzeugt; die Dauer hängt von Ihrem Gerät ab.",
      },
      {
        q: "Wird mein Text hochgeladen?",
        a: "Von uns nicht. Die Sprachausgabe entsteht in Ihrem Browser; getippter Text und erzeugtes Audio werden durch unseren Code nicht vom Gerät gesendet.",
      },
      {
        q: "Kann ich MP3 herunterladen?",
        a: "Ja, als MP3 oder WAV.",
      },
      {
        q: "Funktioniert es offline?",
        a: "Die Modelldateien bleiben nach dem ersten Laden im Browser gespeichert. Die Seite selbst braucht derzeit noch eine Verbindung.",
      },
    ],
    switchTitle: "Andere Sprachen",
    railTitle: "Ihr Gerät",
    railText:
      "Die Seite nutzt WebGPU, wenn Ihr Browser WebGPU unterstützt, sonst den Hauptprozessor (CPU).",
    draftNote:
      "Entwurf: Übersetzung noch nicht von einer Muttersprachlerin oder einem Muttersprachler geprüft.",
  },
  es: {
    title: "Texto a voz gratis – voces de IA y MP3",
    description:
      "Convierte texto a voz o a audio gratis en tu navegador: voces de IA naturales en español y más idiomas, descarga MP3, sin registro y sin límite diario.",
    h1: "Texto a voz gratis, en tu navegador",
    sub: "Voces naturales que se ejecutan en tu dispositivo. Sin registro, sin subidas por nuestra parte, sin límite diario.",
    privacyLine: "Se ejecuta en tu dispositivo. Nunca subimos tu texto.",
    toolLabel: "Herramienta de texto a voz",
    proofTitle: "Qué hay aquí",
    proofVoices: "voces",
    proofLanguages: "idiomas",
    proofModels: "modelos abiertos",
    proofNote: "Cifras tomadas del registro de voces al compilar la página.",
    voicesTitle: "Las voces",
    voicesAll: "Ver todas las voces",
    howTitle: "Cómo funciona",
    how: [
      "Elige una voz",
      "Se prepara una sola vez y tu navegador la recuerda",
      "El audio se genera en tu dispositivo",
    ],
    arenaTitle: "¿Qué voz suena mejor?",
    arenaText:
      "Vota en duelos a ciegas entre voces y mira cómo se comparan los modelos en velocidad y precisión.",
    arenaCta: "Abrir la arena",
    toolsTitle: "Más herramientas",
    tools: [
      {
        href: "/robot-voice-generator/",
        name: "Voz de robot",
        text: "Tono, velocidad y efectos (página en inglés).",
      },
      {
        href: "/read-pdf-aloud/",
        name: "Leer PDF en voz alta",
        text: "Abre un PDF y sigue el texto resaltado (página en inglés).",
      },
      {
        href: "/pronunciation/",
        name: "Pronunciación",
        text: "Escucha una palabra despacio, con IPA (página en inglés).",
      },
      {
        href: "/audiobook-maker/",
        name: "Creador de audiolibros",
        text: "EPUB o texto largo a un MP3 por capítulo (página en inglés).",
      },
      {
        href: "/voice-over-generator/",
        name: "Locución",
        text: "Líneas, voces y pausas en una línea de tiempo (página en inglés).",
      },
    ],
    languagesTitle: "Idiomas",
    languagesText: "Idiomas con voces en el registro:",
    coverageTitle: "El español de un vistazo",
    coverageText: "Voces que hablan español, por modelo:",
    noVoices: "Todavía no hay voces que hayan pasado nuestra prueba.",
    faqTitle: "Preguntas",
    faq: [
      {
        q: "¿Es de verdad gratis e ilimitado?",
        a: "Sí: sin registro y sin cuenta. No hay un límite fijo de texto: los textos largos se generan por partes en tu dispositivo y el tiempo depende de tu dispositivo.",
      },
      {
        q: "¿Se sube mi texto?",
        a: "Por nuestra parte no. La síntesis se ejecuta en tu navegador; el texto y el audio generado no salen del dispositivo a través de nuestro código.",
      },
      {
        q: "¿Puedo descargar MP3?",
        a: "Sí, en MP3 o WAV.",
      },
      {
        q: "¿Funciona sin conexión?",
        a: "Los archivos del modelo se guardan en el navegador tras la primera descarga. La propia página aún necesita conexión.",
      },
    ],
    switchTitle: "Otros idiomas",
    railTitle: "Tu dispositivo",
    railText:
      "La página usa WebGPU si tu navegador es compatible y, si no, recurre a la CPU.",
    draftNote: "Borrador: traducción aún sin revisar por un hablante nativo.",
  },
  pt: {
    title: "Texto para voz grátis – gerador de voz IA",
    description:
      "Converta texto para voz grátis no navegador: vozes de IA naturais em português e outros idiomas, baixe em MP3, sem cadastro e sem limite diário.",
    h1: "Texto para voz grátis, no seu navegador",
    sub: "Vozes naturais que rodam no seu dispositivo. Sem cadastro, sem upload feito por nós, sem limite diário.",
    privacyLine: "Roda no seu dispositivo. Seu texto nunca é enviado por nós.",
    toolLabel: "Ferramenta de texto para voz",
    proofTitle: "O que você encontra aqui",
    proofVoices: "vozes",
    proofLanguages: "idiomas",
    proofModels: "modelos abertos",
    proofNote:
      "Contado a partir do registro de vozes no momento em que o site é compilado.",
    voicesTitle: "Conheça as vozes",
    voicesAll: "Ver todas as vozes",
    howTitle: "Como funciona",
    how: [
      "Escolha uma voz",
      "Ela fica pronta uma só vez e o navegador a guarda",
      "A fala é gerada no seu dispositivo",
    ],
    arenaTitle: "Qual voz soa melhor?",
    arenaText:
      "Vote em batalhas às cegas entre vozes e veja como os modelos se comparam em velocidade e precisão.",
    arenaCta: "Abrir a arena",
    toolsTitle: "Mais ferramentas",
    tools: [
      {
        href: "/robot-voice-generator/",
        name: "Voz de robô",
        text: "Tom, velocidade e efeitos (página em inglês).",
      },
      {
        href: "/read-pdf-aloud/",
        name: "Ler PDF em voz alta",
        text: "Abra um PDF e acompanhe o texto destacado (página em inglês).",
      },
      {
        href: "/pronunciation/",
        name: "Pronúncia",
        text: "Ouça uma palavra devagar, com IPA (página em inglês).",
      },
      {
        href: "/audiobook-maker/",
        name: "Criador de audiolivros",
        text: "EPUB ou texto longo em um MP3 por capítulo (página em inglês).",
      },
      {
        href: "/voice-over-generator/",
        name: "Locução",
        text: "Linhas, vozes e pausas numa linha do tempo (página em inglês).",
      },
    ],
    languagesTitle: "Idiomas",
    languagesText: "Idiomas com vozes no registro:",
    coverageTitle: "O português em resumo",
    coverageText: "Vozes que falam português, por modelo:",
    noVoices: "Ainda não há vozes que tenham passado no nosso teste.",
    faqTitle: "Perguntas",
    faq: [
      {
        q: "É mesmo grátis e ilimitado?",
        a: "Sim: sem cadastro e sem conta. Não há limite fixo de texto: textos longos são gerados em partes no seu dispositivo, e o tempo depende do seu dispositivo.",
      },
      {
        q: "Meu texto é enviado?",
        a: "Não por nós. A voz roda no seu navegador; o texto digitado e o áudio gerado não saem do seu dispositivo por meio do nosso código.",
      },
      {
        q: "Posso baixar MP3?",
        a: "Sim, em MP3 ou WAV.",
      },
      {
        q: "Funciona offline?",
        a: "Os arquivos do modelo ficam guardados no navegador após o primeiro download. A própria página ainda precisa de conexão.",
      },
    ],
    switchTitle: "Outros idiomas",
    railTitle: "Seu dispositivo",
    railText:
      "A página usa WebGPU quando o navegador oferece suporte e, caso contrário, usa a CPU.",
    draftNote: "Rascunho: tradução ainda não revisada por um falante nativo.",
  },
  fr: {
    title: "Synthèse vocale gratuite en ligne – voix IA",
    description:
      "Synthèse vocale gratuite dans votre navigateur : voix IA naturelles en français et d'autres langues, téléchargement MP3, sans inscription ni limite.",
    h1: "Synthèse vocale gratuite, dans votre navigateur",
    sub: "Des voix naturelles qui fonctionnent sur votre appareil. Sans inscription, sans envoi de texte de notre part, sans limite quotidienne.",
    privacyLine:
      "Fonctionne sur votre appareil. Nous n'envoyons jamais votre texte.",
    toolLabel: "Outil de synthèse vocale",
    proofTitle: "En un coup d'œil",
    proofVoices: "voix",
    proofLanguages: "langues",
    proofModels: "modèles ouverts",
    proofNote:
      "Chiffres tirés du registre des voix lors de la compilation du site.",
    voicesTitle: "Les voix",
    voicesAll: "Voir toutes les voix",
    howTitle: "Comment ça marche",
    how: [
      "Choisissez une voix",
      "Elle se prépare une seule fois et votre navigateur s'en souvient",
      "La voix est générée sur votre appareil",
    ],
    arenaTitle: "Quelle voix sonne le mieux ?",
    arenaText:
      "Votez lors de duels à l'aveugle entre voix et voyez comment les modèles se comparent en vitesse et en précision.",
    arenaCta: "Ouvrir l'arène",
    toolsTitle: "Autres outils",
    tools: [
      {
        href: "/robot-voice-generator/",
        name: "Voix de robot",
        text: "Hauteur, vitesse et effets (page en anglais).",
      },
      {
        href: "/read-pdf-aloud/",
        name: "Lire un PDF à voix haute",
        text: "Ouvrez un PDF et suivez le texte surligné (page en anglais).",
      },
      {
        href: "/pronunciation/",
        name: "Prononciation",
        text: "Écoutez un mot lentement, avec l'alphabet phonétique (page en anglais).",
      },
      {
        href: "/audiobook-maker/",
        name: "Créateur de livres audio",
        text: "Un EPUB ou un long texte devient un MP3 par chapitre (page en anglais).",
      },
      {
        href: "/voice-over-generator/",
        name: "Voix off",
        text: "Lignes, voix et pauses sur une frise (page en anglais).",
      },
    ],
    languagesTitle: "Langues",
    languagesText: "Langues avec des voix dans le registre :",
    coverageTitle: "Le français en bref",
    coverageText: "Voix qui parlent français, par modèle :",
    noVoices: "Aucune voix n'a encore passé notre test.",
    faqTitle: "Questions",
    faq: [
      {
        q: "Est-ce vraiment gratuit et illimité ?",
        a: "Oui : sans inscription ni compte. Il n'y a pas de limite fixe de texte : les textes longs sont générés morceau par morceau sur votre appareil, et la durée dépend de votre appareil.",
      },
      {
        q: "Mon texte est-il envoyé ?",
        a: "Pas par nous. La voix est générée dans votre navigateur ; le texte saisi et l'audio produit ne quittent jamais l'appareil via notre code.",
      },
      {
        q: "Puis-je télécharger en MP3 ?",
        a: "Oui, en MP3 ou en WAV.",
      },
      {
        q: "Cela fonctionne-t-il hors ligne ?",
        a: "Les fichiers du modèle restent dans le navigateur après le premier téléchargement. La page elle-même a encore besoin d'une connexion.",
      },
    ],
    switchTitle: "Autres langues",
    railTitle: "Votre appareil",
    railText:
      "La page utilise WebGPU si votre navigateur le prend en charge, sinon le processeur.",
    draftNote: "Brouillon : traduction pas encore relue par un locuteur natif.",
  },
};

/** The English FAQ (home page), also used for the language pages' neighbours. */
STRINGS.en.faq = [
  {
    q: "Is it really free and unlimited?",
    a: "Yes: no sign-up and no account. Each run accepts {limit} characters; longer text can be read in parts.",
  },
  {
    q: "Is my text uploaded?",
    a: "Not by us. The voice runs in your browser; typed text and generated audio never leave your device through our code.",
  },
  {
    q: "Can I download MP3?",
    a: "Yes, as MP3 or WAV.",
  },
  {
    q: "Does it work offline?",
    a: "Model files stay in your browser after the first download. The page itself still needs a connection.",
  },
];
