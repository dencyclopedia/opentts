// "Why <language> is hard to read aloud": researched notes per language, each with its source. The
// sources were read on 2026-12-23. What our voices do with it is in the test lines above them.
export interface Note {
  title: string;
  text: string;
  source?: { label: string; url: string };
}
export const ABOUT: Record<string, { title: string; items: Note[] }> = {
  es: {
    title: "Spanish spelling is regular; its numbers are not",
    items: [
      {
        title: "12,500.50 and 12.500,50 are the same price",
        text: "Mexico writes decimals after a point, Spain and Argentina after a comma. The academies accept both and ask for a space between thousands instead, 12 500,50, but most price lists still use the other mark. For a voice that leaves a guess, and a wrong guess changes the price. Our rule: three digits after the last mark are thousands, one or two are decimals.",
        source: {
          label: "RAE, Diccionario panhispánico de dudas: números",
          url: "https://www.rae.es/dpd/n%C3%BAmeros",
        },
      },
      {
        title: "Kings are ordinal up to ten, then they are not",
        text: "Felipe VI is read sexto, but Luis XIV is catorce: up to nine the numeral after a name is an ordinal, ten can be either, from eleven on it is a plain number. From siglo XI on, centuries are plain numbers too.",
        source: {
          label: "RAE, Ortografía: los números romanos",
          url: "https://www.rae.es/ortograf%C3%ADa/los-n%C3%BAmeros-romanos",
        },
      },
      {
        title: "The x in México",
        text: "In México, Oaxaca and their relatives the x keeps an old spelling and sounds like the j in jamón, not like ks. In Xochimilco it is an s. No rule covers this: a voice has to know the names.",
        source: {
          label: "RAE, Diccionario panhispánico de dudas: x",
          url: "https://www.rae.es/dpd/x",
        },
      },
    ],
  },
  fr: {
    title: "French is written one way and spoken another",
    items: [
      {
        title: "The h nobody hears still matters",
        text: "Les hommes links with a z sound, les héros must not, or it sounds like les zéros. Both start with a silent h; the dictionary marks the second kind as aspirated, and the sentence around it never tells you which one you have.",
        source: {
          label: "Académie française: le h aspiré",
          url: "https://www.dictionnaire-academie.fr/article/QDL043",
        },
      },
      {
        title: "Quatre-vingt-dix, nonante",
        text: "In France 91 is quatre-vingt-onze, four twenties and eleven. Belgium and Switzerland officially say septante and nonante. None of the voices here has a Belgian or Swiss setting, so write the word out if that is your audience.",
        source: {
          label: "Académie française: septante, octante, nonante",
          url: "https://www.dictionnaire-academie.fr/article/QDL078",
        },
      },
      {
        title: "Final letters that come and go",
        text: "Ils parlent and il parle sound the same. The s of les is silent before parents and spoken before amis. A good French voice works on pairs of words, not on single ones, which is what our liaison line checks.",
      },
    ],
  },
  de: {
    title: "German hides grammar in its punctuation",
    items: [
      {
        title: "A full stop that is not the end of the sentence",
        text: "3. means dritte, dritten or dritter, depending on the words around it, and Ludwig II. is Ludwig der Zweite. A voice that takes the point for a full stop pauses in the wrong place and says drei. We look for the noun or the name next to the number and write the ending out before the voice gets it.",
        source: {
          label: "German National Library, rule on ordinal numbers (EH-K-09)",
          url: "https://wiki.dnb.de/download/attachments/90411359/EH-K-09.pdf?api=v2",
        },
      },
      {
        title: "Words without gaps",
        text: "Geschwindigkeitsbegrenzung is two words glued together, and a reader has to find the seam. The classic trap is Blumentopferde: Blumentopf-Erde is potting soil, while Blumento-Pferde would be some kind of horse. A hyphen at the seam settles it for the voice.",
      },
      {
        title: "Switzerland has no ß",
        text: "Swiss texts write Strasse and gross. In German spelling elsewhere, ss tells the reader that the vowel before it is short, so a voice may shorten it. If a Swiss text sounds clipped, put the ß back before you press Speak: Straße, groß.",
        source: {
          label: "Swiss Standard German, Wikipedia",
          url: "https://en.wikipedia.org/wiki/Swiss_Standard_German",
        },
      },
    ],
  },
  pt: {
    title: "One language, two sounds: Brazil and Portugal",
    items: [
      {
        title: "Portugal swallows vowels, Brazil keeps them",
        text: "European Portuguese reduces its vowels in every syllable without stress; Brazilian Portuguese keeps more of them apart and goes that far only at the end of a word. So a Brazilian voice reading a text from Lisbon sounds foreign there, even when every word is right.",
        source: {
          label: "Kenstowicz and Sandalo, vowel reduction in Portuguese",
          url: "https://jpl.letras.ulisboa.pt/article/id/5642/",
        },
      },
      {
        title: "The letter x is a lottery",
        text: "Xícara has sh, táxi has ks, próximo has s and exame has z, and nothing in the spelling says which. A voice has to know the word. Our test line puts all four side by side.",
        source: {
          label: "Portuguese orthography, Wikipedia",
          url: "https://en.wikipedia.org/wiki/Portuguese_orthography",
        },
      },
      {
        title: "Catorze or quatorze",
        text: "Both spellings of 14 are correct, and each has its own sound. Quatorze is common in Brazil and out of use in Portugal, so a voice that reads 14h30 has already chosen a country for you. Write the word if it matters.",
        source: {
          label: "Dicio: catorze ou quatorze",
          url: "https://www.dicio.com.br/catorze-ou-quatorze/",
        },
      },
    ],
  },
  it: {
    title: "Italian says what it writes, except for the stress",
    items: [
      {
        title: "Prìncipi and princìpi",
        text: "Princes and principles are spelled the same, principi, and only the stress differs. Italian lets you write the accent when a reader could be confused, and a text-to-speech voice is exactly such a reader. The same goes for sùbito and subìto.",
        source: {
          label: "Linkiesta: tra princìpi e prìncipi",
          url: "https://www.linkiesta.it/blog/2013/01/tra-principi-e-principi-io-scelgo-quello-azzurro/",
        },
      },
      {
        title: "Double letters change the word",
        text: "Nono is ninth, nonno is grandfather; pala is a shovel, palla a ball. The only difference is how long the consonant is held. Our first line above tests both pairs in one sentence.",
      },
      {
        title: "The only accent you must write",
        text: "Città, perché and lunedì carry their accent because the stress is on the last letter. Text typed without it (citta, perche) is a different string for a voice, and often a wrongly stressed word. Paste text with its accents.",
        source: {
          label: "Studenti.it: accento e apostrofo",
          url: "https://www.studenti.it/scrivere-accento-apostrofo-errori.html",
        },
      },
    ],
  },
  ru: {
    title: "Russian does not write its stress, and that changes words",
    items: [
      {
        title: "За́мок or замо́к",
        text: "A castle and a padlock are both замок. Stress in Russian can fall on any syllable, it moves between forms of one word, and an o without it turns into an a. Ordinary texts never mark it, so every voice has to guess from the words around it.",
      },
      {
        title: "Everyone skips the dots on ё",
        text: "Все (everyone) and всё (everything) differ by two dots that printed Russian leaves out unless a word could be misread. Read aloud, they are different sounds. If your text is for listening, type ё wherever you would say it.",
        source: {
          label: "N. Eskova on the letter ё (PDF, in Russian)",
          url: "https://orfo.ruslang.ru/docs/articles/eskova-o-bukve-2012.pdf",
        },
      },
      {
        title: "Numbers have cases",
        text: "5 is пять, пяти or пятью, and 1995 году needs девяносто пятом: a digit in a sentence takes the case of the words next to it. Writing digits out correctly is hard enough that research papers use Russian as their test case. Our own rules go by the preposition and the ending of the noun, so к 5 книгам becomes к пяти книгам.",
        source: {
          label: "Zhang and others, Neural Models of Text Normalization",
          url: "https://aclanthology.org/J19-2004/",
        },
      },
    ],
  },
  hi: {
    title: "Devanagari writes sounds that Hindi no longer says",
    items: [
      {
        title: "The vowel you see but do not hear",
        text: "Every Devanagari consonant carries an a unless a sign removes it, but speakers drop many of them: कमला is kamlā, not kamalā. Which ones go depends on the word, and it is the one real exception in how Hindi spelling maps to sound, so researchers train models for it alone.",
        source: {
          label:
            "Arora, Gessler and Schneider on Hindi schwas, arXiv 2004.10353",
          url: "https://arxiv.org/abs/2004.10353",
        },
      },
      {
        title: "25 or २५",
        text: "The constitution asks for the international digits in official Hindi, yet you still meet Devanagari ones in print and on signs. We had to teach one model to accept them: until December 2026 it stopped at the first २.",
        source: {
          label: "Constitution of India, article 343",
          url: "https://www.constitutionofindia.net/articles/article-343-official-language-of-the-union",
        },
      },
      {
        title: "₹12,50,000 is not a typo",
        text: "India groups digits by lakh and crore: after the last three, the commas come every two digits. ₹12,50,000 is बारह लाख पचास हज़ार. A voice that expects commas every three digits can lose its way here, so the page turns the amount into words first.",
        source: {
          label: "Indian numbering system, Wikipedia",
          url: "https://en.wikipedia.org/wiki/Indian_numbering_system",
        },
      },
    ],
  },
  ja: {
    title: "Kanji do not tell you how they sound",
    items: [
      {
        title: "One character, a dozen readings",
        text: "生 alone has twelve listed readings. The right one depends on the word it sits in, so a Japanese voice reads by recognising words. That works for common ones and breaks on names, dates and rare compounds, which is where our lines aim.",
        source: {
          label:
            "Study of kanji readings in Japanese speech models, arXiv 2606.25369",
          url: "https://arxiv.org/abs/2606.25369",
        },
      },
      {
        title: "Dates are vocabulary",
        text: "The first of the month is ついたち, the second ふつか, the twentieth はつか: old native words that have nothing to do with the numbers 1, 2 and 20. But 一日 can also be いちにち, one day. Learners memorise this list. We gave it to the voice in kana, for dates that name the month.",
        source: {
          label: "Tofugu: counting days in Japanese",
          url: "https://www.tofugu.com/japanese/japanese-counter-ka-nichi/",
        },
      },
      {
        title: "The melody is not written either",
        text: "箸 (chopsticks) and 橋 (bridge) are both はし and differ only in pitch. No spelling, not even kana, shows it. A recogniser cannot hear a wrong accent, so for this one your ear is the better test.",
      },
    ],
  },
  ko: {
    title: "Korean has two sets of numbers and moving consonants",
    items: [
      {
        title: "세 시 삼십 분: two number systems in one time",
        text: "Hours take native numbers, minutes take the ones borrowed from Chinese. So 3:30 is 세 시 삼십 분, never 삼 시. Things, people and ages up to 99 usually follow the hours; prices, dates and phone numbers follow the minutes.",
        source: {
          label: "Korean numerals, Wikipedia",
          url: "https://en.wikipedia.org/wiki/Korean_numerals",
        },
      },
      {
        title: "유월 and 시월",
        text: "June and October drop a consonant: 6월 is 유월, not 육월, and 10월 is 시월, not 십월. The digits give no hint, which makes these two months a quick way to check any Korean voice. Here they are written out for it.",
      },
      {
        title: "Letters that change their neighbours",
        text: "신라 is spoken 실라, 같이 is 가치, 독립문 comes out as 동님문. The standard pronunciation has rules for this, so a voice that reads letter by letter is easy to tell apart from one that learned the language.",
        source: {
          label: "Standard pronunciation, Encyclopedia of Korean Culture",
          url: "https://encykorea.aks.ac.kr/Article/E0074527",
        },
      },
    ],
  },
  ar: {
    title: "Arabic leaves its short vowels to the reader",
    items: [
      {
        title: "علم: science, flag, taught or knew",
        text: "Short vowels are marks that ordinary texts leave out. Taken alone, an Arabic word without them can be vowelled in 11.6 ways on average. People solve it from the sentence; a voice has to do the same, and it slips on short sentences that give it little to go on.",
        source: {
          label:
            "Arabic vowelling study citing Debili (2002), arXiv 2109.14150",
          url: "https://arxiv.org/abs/2109.14150",
        },
      },
      {
        title: "You can write the vowels yourself",
        text: "Add the marks to the one word that comes out wrong, عِلْم for science or عَلَم for flag, and leave the rest as it is. On most Arabic keyboards they sit behind Shift or a long press.",
      },
      {
        title: "٢٥ in Cairo, 25 in Casablanca",
        text: "Egypt and the Gulf use both sets of digits; Morocco, Algeria and Tunisia only the ones in this sentence. A text can hold either, so we test both.",
        source: {
          label: "Eastern Arabic numerals, Wikipedia",
          url: "https://en.wikipedia.org/wiki/Eastern_Arabic_numerals",
        },
      },
      {
        title: "Standard Arabic is not what people chat in",
        text: "Egyptian, Levantine and Moroccan Arabic have their own words and no fixed spelling. The voices here have one setting for Arabic, not one per country. Our Egyptian line shows how far that carries.",
      },
    ],
  },
};
