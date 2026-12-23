// German words that show a number with a dot is an ordinal ("3. Oktober", "XX. Jahrhundert") and not
// the end of a sentence. Shared by the sentence chunker and the German rules.
export const MONTHS =
  "Januar Februar März April Mai Juni Juli August September Oktober November Dezember".split(
    " ",
  );
export const MONTH = `(?:${MONTHS.join("|")}|Jänner|Feber|Jan\\.|Feb\\.|Aug\\.|Sept?\\.|Okt\\.|Nov\\.|Dez\\.)`;
export const FEM_NOUN =
  "Klasse|Etage|Liga|Bundesliga|Auflage|Woche|Runde|Stufe|Person|Reihe|Sinfonie|Symphonie|Staffel|Folge|Generation|Halbzeit|Minute|Stunde|Seite|Ausgabe|Dimension|Stelle|Strophe|Ebene|Phase";
export const NEUT_NOUN =
  "Jahrhundert|Jahrtausend|Kapitel|Quartal|Mal|Semester|Jahr|Lebensjahr|Stockwerk|Obergeschoss|Gebot|Halbjahr|Drittel|Viertel";
export const MASC_NOUN =
  "Stock|Platz|Tag|Monat|Weltkrieg|Jahrestag|Geburtstag|Hochzeitstag|Todestag|Teil|Band|Akt|Bezirk|Versuch|Preis|Rang|Spieltag|Advent|Satz|Grad|Breitengrad|Artikel|Internationale[nr]?";
export const NOUN = `(?:${FEM_NOUN}|${NEUT_NOUN}|${MASC_NOUN})(?:s|es|en|n)?`;
/** Words an ordinal follows: am 3., der 2. */
export const ARTICLE =
  "(?:am|im|vom|zum|zur|beim|der|die|das|den|dem|des|ins|ans|ein|eine|einen|einem|einer|jede[rnms]?|diese[rnms]?|sein(?:e[nm]?)?|ihr(?:e[nm]?)?|mein(?:e[nm]?)?|unser(?:e[nm]?)?)";
