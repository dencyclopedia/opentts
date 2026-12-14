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
  points: [string, string, string, string];
  whyTitle: string;
  why: { title: string; text: string }[];
  voicesTitle: string;
  voicesAll: string;
  howTitle: string;
  how: [string, string, string];
  howText: [string, string, string];
  howNote: string;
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
    h1: "Free text to speech online, right in your browser",
    sub: "Natural AI voices that run on your own device. Type or paste text, press Speak, then download MP3 or WAV.",
    privacyLine: "Runs on your device. Your text is never uploaded by us.",
    points: [
      "No sign-up",
      "No daily limit",
      "MP3 and WAV download",
      "Text never uploaded by us",
    ],
    toolLabel: "Text to speech tool",
    whyTitle: "Free, private and unlimited",
    why: [
      {
        title: "Private by design",
        text: "The voice runs inside your browser. What you type and the audio you make are never uploaded by us.",
      },
      {
        title: "No limits, no account",
        text: "A free TTS with no sign-up, no credits and no daily cap. Long texts are made piece by piece on your device.",
      },
      {
        title: "{voices} voices in {languages} languages",
        text: "From {models} open models, each with its licence shown, so you know what you may do with the audio.",
      },
      {
        title: "Download text to speech as MP3 or WAV",
        text: "Save the result for videos, slides, e-learning or audiobooks, subject to the voice's licence.",
      },
    ],
    voicesTitle: "Text to speech voices: play before you choose",
    voicesAll: "See all voices",
    howTitle: "How it works",
    howText: [
      "Choose from {voices} voices, filtered by language, or keep the default.",
      "The first time, the voice's files download once to your browser (the size depends on the voice) and are kept for next time.",
      "Your own device turns the text into speech; nothing is sent to a speech server.",
    ],
    howNote:
      "Speed depends on your device: a recent laptop or phone is fine, an old one may be slow on the biggest voices. Smaller voices start faster.",
    how: [
      "Pick a voice",
      "It gets ready once and your browser remembers it",
      "Speech is made on your device",
    ],
    arenaTitle: "Which voice sounds best?",
    arenaText:
      "Vote in blind battles between voices and see how the models compare on speed and accuracy.",
    arenaCta: "Open the arena",
    toolsTitle: "Need something specific?",
    tools: TOOLS_EN,
    languagesTitle: "Text to speech in {languages} languages",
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
      {
        q: "Which languages and voices are there?",
        a: "{voices} voices in {languages} languages from {models} open models. Pick the language in the voice list, or browse all voices.",
      },
      {
        q: "Can I use the audio commercially?",
        a: "It depends on the voice. Every voice shows its licence and a badge; voices marked Commercial use OK allow it. The licenses page has the details.",
      },
      {
        q: "Why is the first use slower?",
        a: "The first time, the voice's files are saved in your browser, and the size depends on the voice. After that it starts from your own device without downloading again.",
      },
      {
        q: "Why is it free?",
        a: "The speech is made on your device, so we run no speech servers and have no per-use cost to pass on.",
      },
      {
        q: "Does it work offline?",
        a: "Model files stay in your browser after the first download. The page itself still needs a connection.",
      },
      {
        q: "Are these AI voices?",
        a: "Yes. They are open-source neural (AI) text-to-speech models that run in your browser, not recordings.",
      },
      {
        q: "Is there a male, female or British English voice?",
        a: "Yes. The voice list filters by language, accent and gender as published by each model's author.",
      },
    ],
    switchTitle: "Other languages",
    railTitle: "Your device",
    railText:
      "The page picks WebGPU when your browser has it and falls back to the CPU otherwise.",
    draftNote: "",
  },
  de: {
    title: "Text vorlesen lassen – kostenlos, KI-Stimme, MP3",
    description:
      "Text vorlesen lassen und Text zu Sprache umwandeln: KI-Stimmen im Browser, kostenlos, ohne Anmeldung, MP3-Download. Ihr Text wird von uns nicht hochgeladen.",
    h1: "Text vorlesen lassen – kostenlos im Browser",
    sub: "Text zu Sprache mit natürlichen KI-Stimmen, die auf Ihrem Gerät laufen. Text einfügen, vorlesen lassen, als MP3 oder WAV speichern.",
    privacyLine:
      "Läuft auf Ihrem Gerät. Ihr Text wird von uns nie hochgeladen.",
    points: [
      "Keine Anmeldung",
      "Kein Tageslimit",
      "Download als MP3 und WAV",
      "Text von uns nie hochgeladen",
    ],
    toolLabel: "Werkzeug zum Vorlesen",
    whyTitle: "Kostenlos, privat und unbegrenzt",
    why: [
      {
        title: "Privat von Grund auf",
        text: "Die Stimme läuft in Ihrem Browser. Was Sie tippen und das erzeugte Audio werden von uns nie hochgeladen.",
      },
      {
        title: "Ohne Grenzen, ohne Konto",
        text: "Keine Anmeldung, keine Credits, kein Tageslimit. Lange Texte werden Stück für Stück auf Ihrem Gerät erzeugt.",
      },
      {
        title: "{voices} Stimmen in {languages} Sprachen",
        text: "Aus {models} offenen Modellen, jeweils mit angezeigter Lizenz, damit Sie wissen, wie Sie das Audio verwenden dürfen.",
      },
      {
        title: "Download als MP3 oder WAV",
        text: "Speichern Sie das Ergebnis für Videos, Folien, E-Learning oder Hörbücher, vorbehaltlich der Lizenz der Stimme.",
      },
    ],
    voicesTitle: "KI-Stimmen zum Anhören",
    voicesAll: "Alle Stimmen ansehen",
    howTitle: "So funktioniert es",
    howText: [
      "Wählen Sie aus {voices} Stimmen, nach Sprache gefiltert, oder behalten Sie die Voreinstellung.",
      "Beim ersten Mal werden die Dateien der Stimme einmal in Ihren Browser geladen (die Größe hängt von der Stimme ab) und für das nächste Mal gespeichert.",
      "Ihr eigenes Gerät wandelt den Text in Sprache um; nichts wird an einen Sprachserver gesendet.",
    ],
    howNote:
      "Das Tempo hängt von Ihrem Gerät ab: Auf einem aktuellen Laptop oder Smartphone läuft es gut, auf einem alten können die größten Stimmen langsam sein. Kleinere Stimmen starten schneller.",
    how: [
      "Stimme wählen",
      "Die Stimme wird einmal vorbereitet, und Ihr Browser merkt sie sich",
      "Die Sprachausgabe entsteht auf Ihrem Gerät",
    ],
    arenaTitle: "Welche Stimme klingt am besten?",
    arenaText:
      "Stimmen Sie in Blindvergleichen ab und sehen Sie, wie die Modelle bei Tempo und Genauigkeit abschneiden.",
    arenaCta: "Zur Arena",
    toolsTitle: "Etwas Bestimmtes vor?",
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
    languagesTitle: "Text zu Sprache in {languages} Sprachen",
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
      {
        q: "Welche Sprachen und Stimmen gibt es?",
        a: "{voices} Stimmen in {languages} Sprachen aus {models} offenen Modellen. Wählen Sie die Sprache in der Stimmenliste oder sehen Sie alle Stimmen an.",
      },
      {
        q: "Darf ich das Audio kommerziell nutzen?",
        a: "Das hängt von der Stimme ab. Jede Stimme zeigt ihre Lizenz und ein Kennzeichen; Stimmen mit dem Kennzeichen für kommerzielle Nutzung erlauben es. Einzelheiten stehen auf der Lizenzseite.",
      },
      {
        q: "Warum ist die erste Nutzung langsamer?",
        a: "Beim ersten Mal werden die Dateien der Stimme in Ihrem Browser gespeichert; die Größe hängt von der Stimme ab. Danach startet sie von Ihrem Gerät, ohne erneuten Download.",
      },
      {
        q: "Warum ist es kostenlos?",
        a: "Die Sprachausgabe entsteht auf Ihrem Gerät, wir betreiben keine Sprachserver und haben keine Kosten pro Nutzung weiterzugeben.",
      },
      {
        q: "Sind das KI-Stimmen?",
        a: "Ja. Es sind offene neuronale (KI-)Sprachmodelle, die in Ihrem Browser laufen, keine Aufnahmen.",
      },
      {
        q: "Gibt es männliche, weibliche oder britische Stimmen?",
        a: "Ja. Die Stimmenliste filtert nach Sprache, Akzent und Geschlecht, wie es der Autor des Modells angibt.",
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
    title: "Texto a voz gratis online – voces de IA y MP3",
    description:
      "Texto a voz online: pasa texto a audio o léelo en voz alta con voces de IA naturales. Gratis, sin registro, descarga MP3. Nunca subimos tu texto.",
    h1: "Texto a voz gratis, en tu navegador",
    sub: "Voces de IA naturales que funcionan en tu dispositivo. Escribe o pega el texto, pulsa Leer y descarga el audio en MP3 o WAV.",
    privacyLine: "Se ejecuta en tu dispositivo. Nunca subimos tu texto.",
    points: [
      "Sin registro",
      "Sin límite diario",
      "Descarga en MP3 y WAV",
      "Texto nunca subido por nosotros",
    ],
    toolLabel: "Herramienta de texto a voz",
    whyTitle: "Gratis, privado e ilimitado",
    why: [
      {
        title: "Privado por diseño",
        text: "La voz funciona dentro de tu navegador. Lo que escribes y el audio que generas nunca los subimos nosotros.",
      },
      {
        title: "Sin límites, sin cuenta",
        text: "Sin registro, sin créditos, sin límite diario. Los textos largos se generan por partes en tu dispositivo.",
      },
      {
        title: "{voices} voces en {languages} idiomas",
        text: "De {models} modelos abiertos, cada una con su licencia visible, para que sepas qué puedes hacer con el audio.",
      },
      {
        title: "Descarga en MP3 o WAV",
        text: "Guarda el resultado para vídeos, presentaciones, e-learning o audiolibros, según la licencia de la voz.",
      },
    ],
    voicesTitle: "Voces de IA para texto a voz: escucha antes de elegir",
    voicesAll: "Ver todas las voces",
    howTitle: "Cómo funciona",
    howText: [
      "Elige entre {voices} voces, filtradas por idioma, o deja la predeterminada.",
      "La primera vez, los archivos de la voz se descargan una vez en tu navegador (el tamaño depende de la voz) y se guardan para la próxima.",
      "Tu propio dispositivo convierte el texto en voz; no se envía nada a un servidor de voz.",
    ],
    howNote:
      "La velocidad depende de tu dispositivo: un portátil o móvil reciente va bien; en uno antiguo las voces más grandes pueden ser lentas. Las voces más pequeñas arrancan antes.",
    how: [
      "Elige una voz",
      "Se prepara una sola vez y tu navegador la recuerda",
      "El audio se genera en tu dispositivo",
    ],
    arenaTitle: "¿Qué voz suena mejor?",
    arenaText:
      "Vota en duelos a ciegas entre voces y mira cómo se comparan los modelos en velocidad y precisión.",
    arenaCta: "Abrir la arena",
    toolsTitle: "¿Necesitas algo concreto?",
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
    languagesTitle: "Texto a voz en {languages} idiomas",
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
      {
        q: "¿Qué idiomas y voces hay?",
        a: "{voices} voces en {languages} idiomas de {models} modelos abiertos. Elige el idioma en la lista de voces o mira todas las voces.",
      },
      {
        q: "¿Puedo usar el audio con fines comerciales?",
        a: "Depende de la voz. Cada voz muestra su licencia y una etiqueta; las voces con la etiqueta de uso comercial lo permiten. Los detalles están en la página de licencias.",
      },
      {
        q: "¿Por qué la primera vez tarda más?",
        a: "La primera vez, los archivos de la voz se guardan en tu navegador; el tamaño depende de la voz. Después arranca desde tu dispositivo, sin volver a descargar.",
      },
      {
        q: "¿Por qué es gratis?",
        a: "La voz se genera en tu dispositivo, así que no mantenemos servidores de voz ni tenemos un coste por uso que trasladar.",
      },
      {
        q: "¿Son voces de IA?",
        a: "Sí. Son modelos neuronales (IA) de código abierto que funcionan en tu navegador, no grabaciones.",
      },
      {
        q: "¿Hay voces masculinas, femeninas o británicas?",
        a: "Sí. La lista de voces filtra por idioma, acento y género según lo publica el autor de cada modelo.",
      },
    ],
    switchTitle: "Otros idiomas",
    railTitle: "Tu dispositivo",
    railText:
      "La página usa WebGPU si tu navegador es compatible y, si no, recurre a la CPU.",
    draftNote: "Borrador: traducción aún sin revisar por un hablante nativo.",
  },
  pt: {
    title: "Texto para voz grátis – leitor de texto e voz IA",
    description:
      "Converta texto em voz ou em áudio: leitor de texto com vozes de IA naturais no navegador. Grátis, sem cadastro, baixe em MP3. Nunca enviamos seu texto.",
    h1: "Texto para voz grátis, no seu navegador",
    sub: "Vozes de IA naturais que rodam no seu dispositivo. Cole o texto, clique em Ler e baixe o áudio em MP3 ou WAV.",
    privacyLine: "Roda no seu dispositivo. Seu texto nunca é enviado por nós.",
    points: [
      "Sem cadastro",
      "Sem limite diário",
      "Download em MP3 e WAV",
      "Texto nunca enviado por nós",
    ],
    toolLabel: "Ferramenta de texto para voz",
    whyTitle: "Grátis, privado e ilimitado",
    why: [
      {
        title: "Privado por princípio",
        text: "A voz roda dentro do seu navegador. O que você digita e o áudio gerado nunca são enviados por nós.",
      },
      {
        title: "Sem limites, sem conta",
        text: "Sem cadastro, sem créditos, sem limite diário. Textos longos são gerados em partes no seu dispositivo.",
      },
      {
        title: "{voices} vozes em {languages} idiomas",
        text: "De {models} modelos abertos, cada uma com a licença à vista, para você saber o que pode fazer com o áudio.",
      },
      {
        title: "Download em MP3 ou WAV",
        text: "Salve o resultado para vídeos, apresentações, e-learning ou audiolivros, conforme a licença da voz.",
      },
    ],
    voicesTitle: "Vozes de IA para ouvir antes de escolher",
    voicesAll: "Ver todas as vozes",
    howTitle: "Como funciona",
    howText: [
      "Escolha entre {voices} vozes, filtradas por idioma, ou mantenha a padrão.",
      "Na primeira vez, os arquivos da voz são baixados uma vez no seu navegador (o tamanho depende da voz) e ficam guardados para a próxima.",
      "Seu próprio dispositivo transforma o texto em fala; nada é enviado a um servidor de voz.",
    ],
    howNote:
      "A velocidade depende do seu dispositivo: um notebook ou celular recente vai bem; num aparelho antigo as vozes maiores podem ser lentas. As vozes menores começam mais rápido.",
    how: [
      "Escolha uma voz",
      "Ela fica pronta uma só vez e o navegador a guarda",
      "A fala é gerada no seu dispositivo",
    ],
    arenaTitle: "Qual voz soa melhor?",
    arenaText:
      "Vote em batalhas às cegas entre vozes e veja como os modelos se comparam em velocidade e precisão.",
    arenaCta: "Abrir a arena",
    toolsTitle: "Precisa de algo específico?",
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
    languagesTitle: "Texto para voz em {languages} idiomas",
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
      {
        q: "Quais idiomas e vozes existem?",
        a: "{voices} vozes em {languages} idiomas, de {models} modelos abertos. Escolha o idioma na lista de vozes ou veja todas as vozes.",
      },
      {
        q: "Posso usar o áudio comercialmente?",
        a: "Depende da voz. Cada voz mostra sua licença e um selo; as vozes com o selo de uso comercial permitem. Os detalhes estão na página de licenças.",
      },
      {
        q: "Por que o primeiro uso demora mais?",
        a: "Na primeira vez, os arquivos da voz são guardados no seu navegador; o tamanho depende da voz. Depois ela inicia a partir do seu dispositivo, sem baixar de novo.",
      },
      {
        q: "Por que é grátis?",
        a: "A fala é gerada no seu dispositivo, então não mantemos servidores de voz nem temos custo por uso para repassar.",
      },
      {
        q: "São vozes de IA?",
        a: "Sim. São modelos neurais (IA) de código aberto que rodam no seu navegador, não gravações.",
      },
      {
        q: "Há vozes masculinas, femininas ou britânicas?",
        a: "Sim. A lista de vozes filtra por idioma, sotaque e gênero, conforme publicado pelo autor de cada modelo.",
      },
    ],
    switchTitle: "Outros idiomas",
    railTitle: "Seu dispositivo",
    railText:
      "A página usa WebGPU quando o navegador oferece suporte e, caso contrário, usa a CPU.",
    draftNote: "Rascunho: tradução ainda não revisada por um falante nativo.",
  },
  fr: {
    title: "Synthèse vocale gratuite – voix IA en ligne, MP3",
    description:
      "Synthèse vocale gratuite\u202f: texte en voix avec des voix IA naturelles dans votre navigateur. Sans inscription, MP3, sans limite. Texte jamais envoyé par nous.",
    h1: "Synthèse vocale gratuite avec voix IA, dans votre navigateur",
    sub: "Des voix IA naturelles qui fonctionnent sur votre appareil. Collez votre texte, cliquez sur Lire, puis téléchargez en MP3 ou WAV.",
    privacyLine:
      "Fonctionne sur votre appareil. Nous n'envoyons jamais votre texte.",
    points: [
      "Sans inscription",
      "Sans limite quotidienne",
      "Téléchargement MP3 et WAV",
      "Texte jamais envoyé par nous",
    ],
    toolLabel: "Outil de synthèse vocale",
    whyTitle: "Gratuit, privé et illimité",
    why: [
      {
        title: "Privé par conception",
        text: "La voix fonctionne dans votre navigateur. Ce que vous saisissez et l'audio produit ne sont jamais envoyés par nous.",
      },
      {
        title: "Sans limite, sans compte",
        text: "Pas d'inscription, pas de crédits, pas de limite quotidienne. Les longs textes sont générés morceau par morceau sur votre appareil.",
      },
      {
        title: "{voices} voix en {languages} langues",
        text: "Issues de {models} modèles ouverts, chacune avec sa licence affichée, pour savoir ce que vous pouvez faire de l'audio.",
      },
      {
        title: "Téléchargement en MP3 ou WAV",
        text: "Enregistrez le résultat pour vos vidéos, présentations, e-learning ou livres audio, selon la licence de la voix.",
      },
    ],
    voicesTitle: "Voix IA à écouter avant de choisir",
    voicesAll: "Voir toutes les voix",
    howTitle: "Comment ça marche",
    howText: [
      "Choisissez parmi {voices} voix, filtrées par langue, ou gardez celle par défaut.",
      "La première fois, les fichiers de la voix sont téléchargés une fois dans votre navigateur (la taille dépend de la voix) et conservés pour la suite.",
      "Votre propre appareil transforme le texte en parole ; rien n'est envoyé à un serveur vocal.",
    ],
    howNote:
      "La vitesse dépend de votre appareil : un ordinateur ou un téléphone récent convient ; sur un ancien, les plus grosses voix peuvent être lentes. Les voix plus petites démarrent plus vite.",
    how: [
      "Choisissez une voix",
      "Elle se prépare une seule fois et votre navigateur s'en souvient",
      "La voix est générée sur votre appareil",
    ],
    arenaTitle: "Quelle voix sonne le mieux ?",
    arenaText:
      "Votez lors de duels à l'aveugle entre voix et voyez comment les modèles se comparent en vitesse et en précision.",
    arenaCta: "Ouvrir l'arène",
    toolsTitle: "Besoin de quelque chose de précis ?",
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
    languagesTitle: "Synthèse vocale en {languages} langues",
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
      {
        q: "Quelles langues et quelles voix ?",
        a: "{voices} voix en {languages} langues issues de {models} modèles ouverts. Choisissez la langue dans la liste des voix ou voyez toutes les voix.",
      },
      {
        q: "Puis-je utiliser l'audio à des fins commerciales ?",
        a: "Cela dépend de la voix. Chaque voix affiche sa licence et un badge ; les voix portant le badge d'usage commercial l'autorisent. Les détails sont sur la page des licences.",
      },
      {
        q: "Pourquoi la première utilisation est-elle plus lente ?",
        a: "La première fois, les fichiers de la voix sont enregistrés dans votre navigateur ; la taille dépend de la voix. Ensuite elle démarre depuis votre appareil, sans nouveau téléchargement.",
      },
      {
        q: "Pourquoi est-ce gratuit ?",
        a: "La voix est générée sur votre appareil : nous n'exploitons aucun serveur vocal et n'avons pas de coût par usage à répercuter.",
      },
      {
        q: "Ce sont des voix d'IA\u202f?",
        a: "Oui. Ce sont des modèles neuronaux (IA) ouverts qui fonctionnent dans votre navigateur, pas des enregistrements.",
      },
      {
        q: "Y a-t-il des voix masculines, féminines ou britanniques\u202f?",
        a: "Oui. La liste des voix filtre par langue, accent et genre, tels que publiés par l'auteur de chaque modèle.",
      },
    ],
    switchTitle: "Autres langues",
    railTitle: "Votre appareil",
    railText:
      "La page utilise WebGPU si votre navigateur le prend en charge, sinon le processeur.",
    draftNote: "Brouillon : traduction pas encore relue par un locuteur natif.",
  },
};
