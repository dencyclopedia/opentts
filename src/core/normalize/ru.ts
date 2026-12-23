// Russian: numbers, prices, dates, times, years, ordinals and abbreviations in words, in the case and
// gender the sentence asks for. There is no dictionary here: the case comes from the preposition in
// front of a number and the ending of the word behind it, plus short lists of the words where an
// ending misleads. ru-forms.ts holds the forms themselves.
import {
  type Case,
  CURRENCIES,
  DEGREE,
  HOUR,
  type Noun,
  PERCENT,
  SCALE_WORDS,
  UNITS,
  cardinalIn,
  counted,
  decimalIn,
  few,
  oneAndHalf,
  ordinal,
} from "./ru-forms";
import {
  type Context,
  type Gender,
  type Language,
  NUM,
  abbreviations,
  numbers,
  parseNumber,
  previousWord,
  roman,
} from "./shared";

const MONTHS =
  "января февраля марта апреля мая июня июля августа сентября октября ноября декабря".split(
    " ",
  );
const MONTH = `(?:${MONTHS.join("|")})`;
/** A month in any case, or a season or part of a year: "в августе 2010", "в конце 1941". */
const PART_OF_YEAR =
  "(?:(?:январ|феврал|апрел|июн|июл|сентябр|октябр|ноябр|декабр)(?:ь|я|е|ю|ем|ём)|март(?:а|е|у|ом)?|август(?:а|е|у|ом)?|ма(?:й|я|е|ю|ем)|зим(?:а|ы|ой|у)|весн(?:а|ы|ой|у)|лет(?:о|а|ом)|осен(?:ь|и|ью)|кон(?:ец|ца|це|цу|цом)|начал(?:о|а|е|у|ом)|середин(?:а|ы|е|у|ой)|половин(?:а|ы|е|у|ой)|квартал(?:а|е|у|ом)?|полугоди(?:е|я|и|ю|ем))";

// ---- which case the words in front of a number ask for ----

const FILLER =
  /(?:^|\s)(?:примерно|приблизительно|почти|лишь|всего|только|ровно|целых|где-то|максимум|минимум|плюс|минус)\s+$/iu;
const start = "(?:^|[^\\p{L}\\p{N}-])";
const end = "\\s+$";
const governs = (words: string) =>
  new RegExp(`${start}(?:${words})${end}`, "iu");
const GENITIVE = governs(
  "около|до|после|от|ото|из|из-за|из-под|без|для|против|среди|более|менее|больше|меньше|свыше|старше|младше|моложе|выше|ниже|ближе|дальше|глубже|дороже|дешевле|короче|длиннее|легче|тяжелее|порядка|кроме|вокруг|вместо|помимо|у|в течени[ие]|на протяжении|по истечении|в возрасте|в размере|в количестве|на расстоянии|на высоте|на глубине|на дистанции|на уровне|в радиусе|в пределах|не хват(?:ает|ало|ит|ило)|недоста[её]т|в составе|в числе|в число|при температуре|достиг\\p{L}*|участни(?:к|ца|ка|ку|ком|ки|ков)|автор(?:а|ом|ы)?|обладател(?:ь|я|ем|ьница)|победител(?:ь|я|ем|ьница)|владел(?:ец|ьца|ьцем)|создател(?:ь|я|ем)|гибел[ьи]|смерт[ьи]|половин[аеыу]|большинств[оае]|усилиями|силами",
);
const FROM_OR_WITH = governs("с|со");
const DATIVE = governs(
  "к|ко|благодаря|согласно|вопреки|равн(?:о|а|ы|ый|ая|ое|ым|ой)",
);
const INSTRUMENTAL = governs("между|над|перед");
const IN_OR_ON = governs("в|во|на");
const ABOUT = governs("о|об|при");
/** "переселить 1000 семей", but not "может быть 1000". */
const INFINITIVE = /(?:^|\s)(?!быть\s)\p{L}{2,}[аеиыоуя]ть(?:ся)?\s+$/iu;
const ACCUSATIVE = governs(
  "за|через|про|сквозь|спустя|под|по|составля(?:ет|ла|л|ло|ют)|состави(?:т|л|ла|ло|ли)|насчитыва(?:ет|л|ла|ло|ют)|име(?:ет|л|ла|ли|ют)|занима(?:ет|л|ла)|занял[аио]?|набрал[аи]?|прош[её]л|прошл[аи]|весит|весил[аи]?|сто(?:ит|ил[аио]?|ят)|дл(?:ится|ил(?:ся|ась|ось|ись))|получ(?:ит|ил[аи]?)|потерял[аи]?|заработал[аи]?|отдал[аи]?|забил[аи]?|сыграл[аи]?|пров[её]л|провел[аи]|выиграл[аи]?|собрал[аи]?|потратил[аи]?|купил[аи]?|заплатил[аи]?|съел[аи]?|взял[аи]?|прожил[аи]?|написал[аи]?|прочитал[аи]?|каждые",
);
/** "между 5 и", "от 20, 30 или", "в 5–": what stood in front of the first number holds for the next. */
const EARLIER_NUMBER =
  /[\d ,.%]*\d(?:-[а-я]{1,3})?(?:\s(?:и|или)\s|,\s|\s?[–—-]\s?)$/iu;

const withoutEarlier = (text: string): string => {
  let t = text.replace(/\u00a0/g, " ");
  // The hyphen of "3-5" has been taken for the sign of the 5.
  if (/\d$/.test(t)) t += "-";
  for (let i = 0; i < 6 && EARLIER_NUMBER.test(t); i++)
    t = t.replace(EARLIER_NUMBER, " ");
  return t;
};
type Asked = "g" | "c" | "d" | "i" | "v" | "p" | "a" | "";
/** g, d, i, p, a: that case. "c" is «с» (genitive or instrumental), "v" is «в» or «на». */
function asked(text: string): Asked {
  let t = withoutEarlier(text);
  t = t.replace(/\($/, "").replace(FILLER, " ");
  if (GENITIVE.test(t)) return "g";
  if (DATIVE.test(t)) return "d";
  if (INSTRUMENTAL.test(t)) return "i";
  if (FROM_OR_WITH.test(t)) return "c";
  if (IN_OR_ON.test(t)) return "v";
  if (ABOUT.test(t)) return "p";
  if (ACCUSATIVE.test(t) || INFINITIVE.test(t)) return "a";
  // "последних 5 лет", "первыми 20 игроками"
  if (
    /(?:^|\s)(?:последн|перв|следующ|предыдущ|ближайш|остальн|эт)(?:их|ых)\s+$/iu.test(
      t,
    )
  )
    return "g";
  return "";
}

// ---- what the word behind a number says ----

const NOT_NOUNS =
  /^(?:и|или|ли|не|ни|но|на|до|по|за|из|к|ко|с|со|у|о|об|от|а|в|во|для|при|про|над|под|без|из-за|после|также|тоже|это|то|же|бы|как|что|чтобы|где|когда|если|его|ему|ей|её|ее|им|их|них|ним|ней|она|оно|они|он|мы|вы|я|был|была|было|были|будет|будут|есть|нет|уже|ещё|еще|там|здесь|тут|так|только|более|менее|больше|меньше|примерно|против|среди|около|утра|вечера|ночи|дня|который|которая|которые|чем|всего|раз|сам|сами|прямо|стал|стала|стали|либо|даже|тогда|потом|затем|сразу|сейчас)$/u;
const ADJECTIVE =
  /(?:[жчшщкгхн]их|ых|[нкгхжшщ]им|ым|ими|ыми|ые|(?:[цс]к|[гхжчшщ])ие|[тд]ние|ый|[цс]кий|[тдхжмш]ний|[шщ]ий|ая|яя|[кнмвртлдпбсз]ую|юю|[кнмвртлдпбсзгх]ое|[шщн]ее|[^ч]ого|[^л]его|ому|ему)$/u;
const SHORT_ADJ = /(?:ой|ей|ом|ем)$/u;

interface Phrase {
  /** The first adjective, if any, and the noun; "" when there is none. */
  adj: string;
  noun: string;
}
function phrase(after: string): Phrase {
  const words = /^(?:\s?[-–—]\s?\d[\d ]*)?((?:[ \u00a0]+[\p{L}-]+){0,4})/u
    .exec(after)![1]!
    // A capital is a name, not the thing counted ("на с. 5 Иванов").
    .replace(
      /[ \u00a0](?!\p{Lu}\p{Ll}+(?:ого|ой|ом|ый|ая|ую|их|ых|ах|ях|ам|ям|ами|ями|ов|ев)(?!\p{L}))\p{Lu}.*$/u,
      "",
    )
    .toLowerCase()
    .replace(/ё/g, "е")
    .split(/[ \u00a0]+/)
    .slice(1);
  let adj = "";
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    if (NOT_NOUNS.test(w)) return { adj, noun: "" };
    const next = words[i + 1] ?? "";
    // "пехотной дивизии", "первом этаже": -ой and -ом are adjectives only with a noun behind.
    if (
      w.length > 3 &&
      (ADJECTIVE.test(w) ||
        (SHORT_ADJ.test(w) &&
          /(?:(?:ск|цк|н|в)(?:ой|ом)|\p{L}{2}[дтхжнвь]н(?:ем|ей))$/u.test(w) &&
          next.length > 3 &&
          !NOT_NOUNS.test(next) &&
          (/(?:ом|ем)$/u.test(w) ? /[еу]$/u : /[иеы]$/u).test(next)))
    ) {
      adj ||= w;
      continue;
    }
    return { adj, noun: w };
  }
  return { adj, noun: "" };
}

/** Things that are numbered rather than counted: 5 класс is "пятый класс". */
const FEM =
  "степен|категори|групп|сери|глав|стать|дивизи|арми|бригад|рот|эскадриль|флотили|минут|недел|страниц|строк|палат|школ|очеред|част|четверт|гильди|остановк|станци|лини|смен|попытк|ступен|позици|верси|лекци";
const NEUT = "мест|тысячелети|издани|отделени|управлени|полугоди";
const MASC =
  "класс|этаж|сезон|курс|том|тур|раунд|полк|батальон|корпус|округ|отряд|созыв|съезд|ранг|разряд|урок|выпуск|номер|канал|размер|уров(?:ен)?|параграф|пункт|раздел|эпизод|чемпионат|матч|вагон|маршрут|подъезд|квартал|ряд|билет|вариант|дн|ден|месяц|год|век|километр|час|тайм|период|эшелон|участок|участк|флот|конкурс|фестивал|легион|розыгрыш";
const NUMBERED = new RegExp(
  `^(?:(${FEM})(?:а|я|ь|ы|и|е|у|ю|ой|ью|(?<=[иь]|недел)ей)|(${NEUT})(?:о|е|а|я|у|ю|и|ом|ем)|(${MASC})(?:ь|а|я|у|ю|е|ом|ем|ем)?)$`,
  "u",
);
/** With 1 or 21 both readings exist; these are read as ordinals. */
const FIRST =
  /^(?:класс|этаж|курс|сезон|мест|тур(?!нир)|том|глав|степен|категори|разряд|ранг|созыв|уров|подъезд|квартал|раунд|эшелон|флотили|полк|дивизи|арми|бригад|батальон|гильди|минуте|полугоди|тайм|корпус)/u;
/** After 2, 3, 4 the genitive singular is ambiguous ("3 класса"); these are nearly always ordinals. */
const RANKED = /^(?:степени|ранга|созыва|гильдии|разряда|категории)$/u;
const BETWEEN_GRADES =
  /(?:уч(?:ени|ащ|ебник)\p{L}*|для|программ\p{L}*|выпускник\p{L}*|старшин\p{L}*|полк\p{L}*|рот\p{L}*|батальон\p{L}*|дивизи\p{L}*)\s+$/iu;

/** The ordinal ending an adjective or a numbered noun asks for, or null. */
function ordinalForm(p: Phrase, where: Asked): string | null {
  const a = /(?:ы|и|о|е|а|я|у|ю)?(?:й|го|му|м|е|я|ю)$/u.exec(p.adj)?.[0];
  if (p.adj && a) {
    const e: Record<string, string> = {
      ый: "ый",
      ий: "ый",
      ого: "ого",
      его: "ого",
      ому: "ому",
      ему: "ому",
      ой: "ой",
      ей: "ой",
      ом: "ом",
      ем: "ом",
      ая: "ая",
      яя: "ая",
      ую: "ую",
      юю: "ую",
      ое: "ое",
      ее: "ое",
    };
    return e[a] ?? null;
  }
  const x = p.noun === "недель" ? null : NUMBERED.exec(p.noun);
  if (!x || p.adj) return null;
  const w = p.noun;
  if (x[1])
    return /[ая]$/u.test(w) || (/ь$/u.test(w) && !/ью$/u.test(w))
      ? "ая"
      : /[^ь][ую]$/u.test(w)
        ? "ую"
        : "ой";
  const last = w.slice((x[2] ?? x[3])!.length).replace(/^ь/, "");
  if (x[2]) {
    if (last === "о" || (last === "е" && x[2] !== "мест")) return "ое";
  } else if (!last) return "ый";
  if (last === "а" || last === "я") return "ого";
  if (last === "ом" || last === "ем") return "ым";
  if (last === "у" || last === "ю")
    return where === "v" && /^(?:году|ряду|полку|часу)$/u.test(w)
      ? "ом"
      : "ому";
  return "ом";
}

const FEM_IN_E =
  /^(?:команд|встреч|минут|секунд|недел|книг|страниц|игр|школ|групп|комнат|квартир|улиц|стран|точк|строк|карт|машин|миле|полос|тысяч|тонн|шахт|ламп|задач|статуэтк|книжк|кнопк|стойк|бутылк|кошк|собак|девочк|девушк|женщин|рыб|картин|коробк|попытк|ошибк|песн|программ|систем|фирм|церкв|баз|зон|сред|книж|вышк|турбин|камер|единиц|корзин|таблиц|ветк)(?:е|и)$/u;
const MASC_IN_KE =
  /(?:участке|рынке|списке|пос[её]лке|городке|подарке|цветке|парке|полке|банке|танке|диске|замке|кусочке|звонке|снимке|рисунке|отрывке|переулке|перекр[её]стке|промежутке|порядке|ящике|домике|человеке|веке|языке|уроке|блоке|потоке)$/u;
const feminineInE = (w: string): boolean =>
  FEM_IN_E.test(w) || (/[тшжчвлнрбс]ке$/u.test(w) && !MASC_IN_KE.test(w));
const FEM_SOFT =
  /(?:ость|есть|знь|сеть|часть|площадь|область|ночь|дочь|вещь|речь|печь|дверь|степень|ступень|очередь|тетрадь|лошадь|модель|панель|цель|роль|боль|мышь|кровать|запись|подпись|рукопись|новость|кость|медаль|деталь|осень|болезнь|мысль|связь|крепость|должность)$/u;
const MASC_IN_A = /^(?:мужчина|дядя|папа|дедушка|судья|юноша|коллега)$/u;
/** Genitives in -а and -я that look like feminine nominatives. */
const GENITIVE_A =
  /^(?:года|часа|дня|месяца|века|раза|(?:кило|санти|милли)?метра|(?:кило|милли)?грамма|литра|гектара|рубля|доллара|фунта|процента|градуса|балла|миллиона|миллиарда|человека|ребенка|депутата|участника|игрока|матча|сезона|жителя|члена|сотрудника|студента|ученика|солдата|дома|двора|города|экземпляра|представителя|места|очка|слова|дела|окна|учреждения|предприятия|здания)$/u;
/** Genitive plurals that decide between "два" and "двух". */
const GENITIVE_PLURAL =
  /(?:[^р]ов|ев|ей|(?:женщ|мужч|маш)ин|^лет|^стран|^книг|^команд|^минут|^секунд|^недель|^человек|^тысяч|^копеек|^семей|^групп|^мест|^детей|^людей|^школ|^улиц|^игр|^побед)$/u;

/** One: its gender and case are those of a singular noun. */
function one(p: Phrase, where: Asked): [Case, Gender] {
  const { adj, noun } = p;
  const byPreposition: Case =
    where === "g" || where === "c"
      ? "g"
      : where === "d" || where === "i" || where === "p"
        ? where
        : where === "a" || where === "v"
          ? "a"
          : "n";
  const oblique = (c: Case): Case =>
    c === "n" || c === "a" ? (where === "v" ? "p" : "g") : c;
  if (/(?:ая|яя)$/u.test(adj)) return ["n", "f"];
  if (/(?:ую|юю)$/u.test(adj)) return ["a", "f"];
  if (/(?:ое|ее)$/u.test(adj)) return ["n", "n"];
  if (/(?:ого|его)$/u.test(adj)) return ["g", "m"];
  if (/(?:ому|ему)$/u.test(adj)) return ["d", "m"];
  if (/(?:ой|ей)$/u.test(adj)) return [oblique(byPreposition), "f"];
  if (/(?:ом|ем)$/u.test(adj)) return ["p", "m"];
  if (/(?:ый|ий)$/u.test(adj)) return ["n", "m"];
  if (/(?:ых|их)$/u.test(adj) || !noun) return [byPreposition, "m"];
  if (/(?:а|я)$/u.test(noun)) {
    if (MASC_IN_A.test(noun)) return ["n", "m"];
    return where === "g" || where === "c" || GENITIVE_A.test(noun)
      ? ["g", "m"]
      : ["n", "f"];
  }
  if (/мя$/u.test(noun) || /о$/u.test(noun)) return ["n", "n"];
  if (/(?:ы|и)$/u.test(noun))
    return /тии$/u.test(noun) && where === "v"
      ? ["p", "n"]
      : [oblique(byPreposition), "f"];
  if (/(?:у|ю)$/u.test(noun) && !/ью$/u.test(noun))
    return where === "d" ? ["d", "m"] : ["a", "f"];
  if (/е$/u.test(noun)) {
    if (/(?:ие|ье|поле|море)$/u.test(noun)) return ["n", "n"];
    return [
      where === "d" || where === "a" ? "d" : "p",
      feminineInE(noun) ? "f" : "m",
    ];
  }
  if (/(?:ом|ем)$/u.test(noun)) return ["i", "m"];
  if (/(?:^|\p{L})(?:сло|бо|стро|геро|засто|просто)й$/u.test(noun))
    return [byPreposition === "a" ? "a" : "n", "m"];
  if (/ей$/u.test(noun) && where !== "c" && where !== "i")
    return [byPreposition, "m"];
  if (/(?:[^н]ой|ей|ью)$/u.test(noun)) return ["i", "f"];
  if (/ь$/u.test(noun) && FEM_SOFT.test(noun))
    return [byPreposition === "a" ? "a" : "n", "f"];
  if (/(?:ов|ев|лет|человек)$/u.test(noun)) return [byPreposition, "m"];
  return [byPreposition === "a" ? "a" : "n", "m"];
}

/** Two and more: the noun is a plural that shows its case, or the preposition decides. */
function many(n: number, p: Phrase, where: Asked): [Case, Gender] {
  const { adj, noun } = p;
  const f: Gender =
    /(?:ы|и)$/u.test(noun) &&
    !/^(?:дни|пути|люди|дети|мужчины|юноши|дедушки|папы|дяди|судьи|коллеги)$/u.test(
      noun,
    )
      ? "f"
      : "m";
  const shown = noun || adj;
  if (/(?:ами|ями|ьми|ыми|ими)$/u.test(shown)) return ["i", f];
  if (
    /(?:ам|ям)$/u.test(noun) &&
    !/^(?:дам|драм|реклам|лам|ям|рам|программ|телеграмм|там|сам|нам|вам)$/u.test(
      noun,
    )
  )
    return ["d", f];
  if (/(?:ах|ях)$/u.test(noun)) return ["p", f];
  if (!noun && /(?:ым|им)$/u.test(adj)) return ["d", f];
  const plural = few(n) === 1 && GENITIVE_PLURAL.test(noun);
  // "на высоте 3 метра": the noun is a genitive singular, so the number stays as it is.
  if (
    few(n) === 1 &&
    where === "g" &&
    (GENITIVE_A.test(noun) ||
      /^(?:мужчины|женщины|минуты|секунды|недели)$/u.test(noun))
  )
    return ["n", f];
  switch (where) {
    case "g":
    case "c":
      return ["g", f];
    case "d":
      return ["d", f];
    case "i":
      return ["i", f];
    case "p":
      return ["p", f];
    case "v":
      if (!noun && /(?:ых|их)$/u.test(adj)) return ["p", f];
      return [plural && n > 1 ? "g" : "a", f];
    case "a":
      return [plural ? "g" : "a", f];
    default:
      return [plural ? "g" : "n", f];
  }
}

const LABEL =
  /(?:^|[^\p{L}])(?:номер|страниц[аеыу]|дом|квартир[аеыу]|глав[аеыу]|част[ьи]|стать[яеию]|пункт[еа]?|раздел[еа]?|автобус[ае]?|маршрут[ае]?|рейс[ае]?|кабинет[ае]?|школ[аеыу]|цифр[аыу]|код|индекс|телефон|задач[аеиу]|вопрос|том|выпуск|серия)\s+$/iu;
/** A whole number with whatever stands around it: a cardinal in its case, or an ordinal. */
function whole(n: number, c: Context): string {
  const where = asked(c.before);
  const p = phrase(c.after);
  // "страница 5", "дом 21": a label, read as it is counted.
  if (LABEL.test(withoutEarlier(c.before))) return cardinalIn(n, "n");
  // "на 3 улице": after two and more a noun in -е can only be singular.
  if (
    n > 1 &&
    n < 1000 &&
    few(n) > 0 &&
    where === "v" &&
    !p.adj &&
    /\p{L}{3,}е$/u.test(p.noun) &&
    !/(?:ше|же|вместе|ранее|далее|нее|ное|шоссе|кафе|купе|евро)$/u.test(
      p.noun,
    ) &&
    !NUMBERED.test(p.noun)
  )
    return ordinal(n, feminineInE(p.noun) ? "ой" : "ом");
  const range = /^\s?[-–—]\s?\d/.test(c.after) || /\d[-–—]?$/.test(c.before);
  if (n > 0 && n < 1000 && !range) {
    const k = few(n);
    const form = ordinalForm(p, where);
    const singular = !!p.adj && form !== null;
    const says =
      form !== null &&
      (k === 2
        ? true
        : k === 1
          ? singular ||
            !/^\p{L}*(?:а|я|ы|и)$/u.test(p.noun) ||
            /(?:^|\s)(?:с|со|до|после|около|от|из|для)\s+$/iu.test(c.before) ||
            RANKED.test(p.noun) ||
            (p.noun === "класса" && BETWEEN_GRADES.test(c.before)) ||
            (/^(?:статьи|роты|дивизии|армии|бригады|полка|батальона)$/u.test(
              p.noun,
            ) &&
              BETWEEN_GRADES.test(c.before))
          : singular
            ? /(?:ого|его|ой|ей)$/u.test(p.adj) && where !== "g"
            : FIRST.test(p.noun) ||
              (p.noun === "статьи" && BETWEEN_GRADES.test(c.before)));
    if (says) return ordinal(n, form);
  }
  const [kase, gender] = few(n) === 0 ? one(p, where) : many(n, p, where);
  return cardinalIn(n, kase, gender);
}

// ---- amounts: a number with a unit, a currency or a percent sign ----

const DISTANCE = /^(?:км|м)$/;
function caseOfAmount(c: Context, unit: string): Case {
  switch (asked(c.before)) {
    case "g":
      return "g";
    case "c":
      return unit === "%" && !/^\s(?:до|на)\s/u.test(c.after) ? "i" : "g";
    case "d":
      return "d";
    case "i":
      return "i";
    case "p":
      return "p";
    case "a":
      return "a";
    case "v":
      // "в 5 км от города", "в 20 % случаев"
      return /(?:^|[^\p{L}])в\s+(?:[\d.,]+\s?[–—-]\s?)?$/iu.test(c.before) &&
        ((DISTANCE.test(unit) &&
          /^\s*\(?(?:от|к|на|по|выше|ниже|до|с[её]в|юж|юг|зап|вост|южн|друг)/u.test(
            c.after,
          )) ||
          (unit === "%" && /^\s\p{Ll}{3,}/u.test(c.after)))
        ? "p"
        : "a";
    default:
      return "n";
  }
}

function amountOf(raw: string, noun: Noun, c: Case): string {
  const p = parseNumber(raw, { thousands: "" });
  if (!p) return "";
  if (p.frac === null || /^0+$/.test(p.frac))
    return `${cardinalIn(p.whole, c, noun.gender)} ${counted(p.whole, noun, c)}`;
  if (p.whole === 1 && p.frac === "5") return oneAndHalf(noun, c);
  const d = decimalIn(p.whole, p.frac, c);
  return d ? `${d} ${noun.sg[1]}` : "";
}

/** 1/8 финала, 2/3 стакана. */
const fractions = (text: string): string =>
  text.replace(
    /(?<![\p{L}\p{N}.,/])(\d{1,2})\/([2-9]|10|12|16|20|32|64|100)(?![\p{L}\p{N}/]|[.,]\d)/gu,
    (s, a: string, b: string, at: number, all: string) => {
      const n = Number(a);
      if (!n || n >= Number(b)) return s;
      const where = asked(all.slice(0, at));
      const c: Case =
        where === "c" ? "g" : where === "v" ? "a" : where === "" ? "n" : where;
      const i = "ngdaip".indexOf(c);
      return `${cardinalIn(n, c, "f")} ${ordinal(Number(b), (few(n) === 0 ? ["ая", "ой", "ой", "ую", "ой", "ой"] : ["ых", "ых", "ым", "ых", "ыми", "ых"])[i]!)}`;
    },
  );

const keys = (o: Record<string, unknown>) =>
  Object.keys(o)
    .sort((a, b) => b.length - a.length)
    .map((k) => k.replace(/[.$/]/g, "\\$&"))
    .join("|");
const SCALE = `(?:тыс|млн|млрд|трлн)(?!\\p{L})\\.?|(?:миллион|миллиард|триллион)(?:а|ов)?|тысяч[аи]?`;
const scaleNoun = (w: string): Noun =>
  SCALE_WORDS[
    w.startsWith("миллион")
      ? "млн"
      : w.startsWith("миллиард")
        ? "млрд"
        : w.startsWith("триллион")
          ? "трлн"
          : w.startsWith("тысяч")
            ? "тыс"
            : w.replace(".", "")
  ]!;
const BEHIND = `°\\s?[CС](?!\\p{L})|°\\s?F(?!\\p{L})|°|%|(?:${keys(CURRENCIES)}|${keys(UNITS)})(?![\\p{L}\\p{N}/])`;
const AMOUNT = new RegExp(
  `(?<![\\p{L}\\p{N}_.,:/])([-−+])?(?:(${NUM})\\s?[–—-]\\s?)?(${NUM})\\s?(?:(${SCALE})(?:\\s?(${BEHIND}))?|(${BEHIND}))(?:(?<=\\p{Ll})\\.(?=\\s+[\\p{Ll}\\d(–—]|\\s*[,;:)]))?(?!\\p{L})`,
  "gu",
);

function amounts(text: string): string {
  return (
    text
      // "на 36 км трассы"
      .replace(
        /(?<=(?:^|\s)на\s)(\d{1,4})(?:-м)?\sкм(?=\s(?:по|шоссе|трасс|автодорог|автотрасс|дороги|МКАД|реки))/giu,
        (_s, n: string) => `${ordinal(Number(n), "ом")} километре`,
      )
      .replace(
        new RegExp(
          `(?<![\\p{L}\\p{N}])([$€£¥₽])\\s?(${NUM})(\\s?(?:${SCALE}))?(?![\\p{L}\\p{N}])`,
          "gu",
        ),
        (_s, sign: string, n: string, scale: string | undefined) =>
          `${n}${scale ?? ""} ${sign}`,
      )
      .replace(
        AMOUNT,
        (s, neg, first, raw, scale, u1, u2, at: number, all: string) => {
          const unit: string | undefined = u1 ?? u2;
          const c = {
            before: all.slice(0, at),
            after: all.slice(at + s.length),
          };
          const degree = unit?.startsWith("°");
          const money = unit ? CURRENCIES[unit] : undefined;
          const noun = !unit
            ? null
            : degree
              ? DEGREE
              : unit === "%"
                ? PERCENT
                : (money?.main ?? UNITS[unit]!);
          // "в 82 т." are volumes, "5 г." and "352 с." are not weights and seconds.
          if (unit === "г" && /^\.\s*(?:$|\p{Lu})/u.test(c.after) && !scale)
            return s;
          const kase = caseOfAmount(c, unit ?? "");
          const tail = !degree
            ? ""
            : /F/.test(unit!)
              ? " Фаренгейта"
              : /[CС]/.test(unit!)
                ? " Цельсия"
                : "";
          const sayOne = (x: string, last: boolean): string => {
            if (scale) {
              const v = amountOf(x, scaleNoun(scale), kase);
              return noun && last ? `${v} ${noun.pl[1]}` : v;
            }
            const p = parseNumber(x, { thousands: "" }, !!money);
            // 1250,50 ₽: roubles and kopecks.
            if (money && p?.frac && p.frac.length <= 2 && money.minor) {
              const cents = Number(p.frac.padEnd(2, "0"));
              const small = cents
                ? `${cardinalIn(cents, kase, money.minor.gender)} ${counted(cents, money.minor, kase)}`
                : "";
              const big = `${cardinalIn(p.whole, kase, money.main.gender)} ${counted(p.whole, money.main, kase)}`;
              return !small ? big : p.whole ? `${big} ${small}` : small;
            }
            const whole = p && p.frac === null ? String(p.whole) : x;
            const v = amountOf(whole, noun!, kase);
            return last ? v : v.replace(/ \p{L}+(?: \p{L}+)?$/u, "");
          };
          const value = sayOne(raw, true);
          if (!value) return s;
          let head = "";
          if (first) {
            const n = parseNumber(first, { thousands: "" });
            head =
              n && n.frac === null
                ? `${cardinalIn(n.whole, kase, (scale ? scaleNoun(scale) : noun!).gender)}${n.whole < 100 ? "-" : " — "}`
                : n
                  ? `${decimalIn(n.whole, n.frac!, kase) ?? first} – `
                  : `${first}–`;
          }
          // A full stop that belonged to "тыс." may also have closed the sentence.
          const stop =
            scale?.endsWith(".") && !unit && /^\s*(?:$|\p{Lu})/u.test(c.after)
              ? "."
              : "";
          const minus =
            neg === "+"
              ? "плюс "
              : neg
                ? /[\p{L}\p{N}]$/u.test(c.before)
                  ? "-"
                  : "минус "
                : "";
          return `${minus}${head}${value}${tail}${stop}`;
        },
      )
  );
}

/** 53-летний, 20-ти, 4-х, 5-ю: numbers glued to an ending or another word. */
const glued = (text: string): string =>
  text
    .replace(
      /(?<![\p{L}\p{N}.,])(\d{1,3})-(?=(?:лет|процентн|метров|километров|сантиметров|миллиметров|литров|градусн|этажн|дневн|часов|минутн|секундн|месячн|недельн|кратн|местн|комнатн|значн|балльн|томн|ярусн|палубн|угольн|серийн|пушечн|дюймов|рублев|битн|струнн|цилиндров|тонн|тысячн|миллионн)\p{L}+)/gu,
      (_s, n) => {
        const v = Number(n);
        const w = cardinalIn(v, "g")
          .replace(/ста(?= |$)/, v >= 100 && v < 200 ? "сто" : "ста")
          .replace("девяноста", "девяносто");
        return (few(v) === 0 ? w.replace(/одного$/, "одно") : w).replace(
          / /g,
          "",
        );
      },
    )
    .replace(
      /(?<![\p{L}\p{N}.,])(\d{1,3})-(ти|и|х|ми|мя|ью|ю|ух|ёх|ех|ум|ём)(?=\s?(\p{L}*))(?!\p{L})/gu,
      (s, a: string, e: string, next: string) => {
        const n = Number(a);
        if (e === "х" && n > 4) return n < 20 && !next ? cardinalIn(n, "g") : s;
        if (/^(?:ми|ю)$/.test(e) && !/(?:ами|ями|ьми|ыми|ими)$/u.test(next))
          return e === "ми" ? cardinalIn(n, "g") : s;
        return cardinalIn(
          n,
          /^(?:ми|мя|ью|ю)$/.test(e) ? "i" : /м$/.test(e) ? "d" : "g",
        );
      },
    );

/** 8 летний, 12 летнего: the hyphen forgotten. "5 летних лагерей" stays. */
const forgotten = (text: string): string =>
  text
    // 1970х, 5й, 2го
    .replace(
      /(?<![\p{L}\p{N}.,-])(\d{1,4})(?=(?:й|я|го|му|х|е|ый|ой|ая|ое|ые|ых|ого|ому|летн\p{L}+|лети\p{L}+)(?!\p{L}))/gu,
      "$1-",
    )
    // 2-х комнатная, 5-тиэтажный, 3-х дневный
    .replace(
      /(?<![\p{L}\p{N}.,])(\d{1,3})-(?:х|ти|и|ми)[- ]?(?=(?:лет|этаж|комнат|днев|серий|мест|знач|крат|процент|час|минут|месяч|недель|томн|литров|метров|килограмм)(?:н|ов)\p{L}+)/gu,
      "$1-",
    )
    .replace(
      /(?<![\p{L}\p{N}.,])(\d{1,3})\s(?=(?:(?:угольн|пушечн|ярусн|гранн|долларов|рублев|килограммов|литров|акров)(?:ый|ая|ое|ого|ой|ую|ому|ым|ом)|часов(?:ой|ая|ое|ую|ого|ому|ым|ом)|летн(?:ий|его|ему|им|ем|яя|ей|юю)|лети(?:е|я|ю|ем|и)|(?:тысяч|миллион|процент|этаж|крат|комнат|днев|минут|серий|мест|знач)н(?:ый|ая|ое|ого|ой|ую|ому|ым|ом)|(?:кило|санти|милли)?метров(?:ый|ая|ое|ого|ой|ую|ому|ым|ом))(?!\p{L}))/gu,
      "$1-",
    )
    .replace(/(?<=\d)-(?=(?:мм|см|км|кг)(?!\p{L}))/gu, " ");

// ---- years ----

const YEAR = "(?:1\\d{3}|20\\d{2}|2100)";
const NOT_BEFORE = "(?<![\\p{L}\\p{N}.,/])";
const FORM_OF: Record<string, string> = {
  год: "ый",
  года: "ого",
  году: "ом",
  годе: "ом",
  годом: "ым",
  годы: "ый",
  годов: "ого",
  годах: "ом",
  годам: "ому",
  годами: "ым",
};
const PLURAL_OF: Record<string, string> = {
  годы: "ые",
  годов: "ых",
  годах: "ых",
  годам: "ым",
  годами: "ыми",
};
/** "г." and "гг." in the form the words in front ask for. */
function yearWord(w: string, before: string): string {
  if (!/^гг?\.?$/.test(w)) return w;
  const many = w.startsWith("гг");
  const where = asked(before);
  const genitive =
    where === "g" ||
    where === "c" ||
    new RegExp(`(?:^|[^\\p{L}])${PART_OF_YEAR}\\s+$`, "iu").test(before);
  if (where === "d") return many ? "годам" : "году";
  if (where === "i") return many ? "годами" : "годом";
  if (genitive) return many ? "годов" : "года";
  return /(?:^|[^\p{L}])(?:в|во|о|об|при)\s+$/iu.test(before)
    ? many
      ? "годах"
      : "году"
    : many
      ? "годы"
      : "год";
}
const stop = (w: string, after: string) =>
  /\.$/.test(w) && /^\s*(?:$|\p{Lu})/u.test(after) ? "." : "";

/** After a preposition, a bare 1983 is a year unless something countable follows. */
const COUNTED_NEXT =
  /^[ \u00a0](?:\p{L}*(?:ов|ев|ей|ах|ях|ам|ям|ами|ями|ых|их|ый|ий|ая)|человек\p{L}*|раза?|тонн\p{L}*|книг|машин|минут|стран|штук|мест|копий|строк|слов|голосов|женщин|мужчин|лет|дол\p{L}*|руб\p{L}*|тыс\p{L}*|мил\p{L}*|экз\p{L}*|чел|шт|дворов|хозяйств|семей|зрителей|мет\p{L}*|кило\p{L}*|верст|миль|десятин|душ|единиц|(?:км|м|см|мм|кг|г|т|л|га|мл|мг|кв|куб)[²³]?)(?!\p{L})/u;
const PLAIN_NEXT =
  /^(?:\s?[.,;:)!?»"](?!\d)|\s?$|\s[–—]|\s(?:и|а|но|в|во|на|с|со|по|от|из|к|о|он|она|они|его|ее|её|был|была|было|были|стал\p{L}*|также|уже|году?|\p{L}+(?:л|ла|ло|ли|лся|лась|лось|лись|ет|ит|ют|ут|ат|ят|ется|ится))(?!\p{L}))/u;

function years(text: string): string {
  let t = text;
  const o = (y: string, form: string) => ordinal(Number(y), form);
  // 1994-2004 гг., в 1911—1913 годах, 1895 и 1897 годами, 1902, 1909 и 1916 годах
  t = t.replace(
    new RegExp(
      `${NOT_BEFORE}(\\d{3,4}(?:(?:\\s?[–—-]\\s?|,\\s|\\s(?:и|или)\\s|/)\\d{2,4})+)\\s?(год(?:ы|ов|ах|ам|ами|а|у|ом)?|гг?\\.?)(?!\\p{L})`,
      "gu",
    ),
    (s, list: string, w: string, at: number, all: string) => {
      const ys = list.match(/\d+/g)!.map(Number);
      if (ys.some((y, i) => (i ? y > 2100 : y < 100 || y > 2100))) return s;
      const before = all.slice(0, at);
      const word = yearWord(w === "г." || w === "г" ? "гг." : w, before);
      const form = FORM_OF[word]!;
      return `${list
        .replace(/\s?[–—-]\s?/g, " – ")
        .replace(/\//g, ", ")
        .replace(/\d+/g, (y) =>
          o(y, form),
        )} ${word}${stop(w, all.slice(at + s.length))}`;
    },
  );
  // 1960–1970-е
  t = t.replace(
    /(?<![\p{L}\p{N}.,])(\d{0,3}0)(\s?[–—-]\s?|\sи\s)(?=(\d{0,3}0)-(е|х|м)(?!\p{L}))/gu,
    (_s, y, sep: string, _z, e: string) =>
      `${o(y, e === "е" ? "ые" : e === "х" ? "ых" : "ым")}${/и/.test(sep) ? sep : " – "}`,
  );
  // 1995 года, в 904 году, к 1990 годам
  t = t.replace(
    /(?<![\p{L}\p{N}.,])(\d{1,4})(?:-([а-яё]{1,3}))?\s?(год(?:ами|а|у|е|ом|ы|ов|ах|ам)?|гг?\.|г(?=[\s,)]|$))(?!\p{L})/gu,
    (
      s,
      y: string,
      suffix: string | undefined,
      w: string,
      at: number,
      all: string,
    ) => {
      const n = Number(y);
      const before = all.slice(0, at);
      const where = asked(before);
      const plural = /^(?:год(?:ы|ов|ах|ам|ами)|гг\.)$/.test(w);
      if ((n > 2100 && !/^год[ау]?$/.test(w)) || !n) return s;
      // "в 1929 г (рус.)" is a year, "1500 г муки" a weight.
      if (w === "г" && n >= 1000 && (n < 1700 || n % 50 === 0)) return s;
      if (n < 1000) {
        const decade = n < 100 && n % 10 === 0 && y.length === 2;
        if (plural && !(decade && !/годам/.test(w))) return s;
        // "2 года", "101 год" are spans of time; "в 904 году" is a year.
        if (!plural && !/^год(?:у|е)$/.test(w)) {
          if (n < 100 || few(n) === 0) return s;
          if (few(n) === 1 && where !== "g" && where !== "c") return s;
        }
        if (
          /^г\.?$/.test(w) &&
          (n < 100 || !/(?:^|\s)(?:в|к|после)\s$/iu.test(before))
        )
          return s;
      }
      const word = yearWord(w, before);
      const range = /(?:^|\s)по\s+$/iu.test(before);
      const form =
        plural && n % 10 === 0 && !range ? PLURAL_OF[word] : FORM_OF[word];
      return `${ordinal(n, word === "году" && (where === "d" || suffix === "му") ? "ому" : form!)} ${word}${stop(w, all.slice(at + s.length))}`;
    },
  );
  // "в 1990-х", "90-е"
  t = t.replace(
    /(?<![\p{L}\p{N}.,])(\d{1,4})-(е|х)(?!\p{L})(?=(\s\p{L}+)?)/gu,
    (s, n: string, e: string, next = "") =>
      e === "х" || (Number(n) % 10 === 0 && Number(n) >= 10)
        ? o(n, e === "е" ? "ые" : "ых")
        : (void next, s),
  );
  // в августе 2010, в конце 1941: genitive, and "года" is said.
  t = t.replace(
    new RegExp(
      `(?<=(?<!\\p{L}|\\d\\s)${PART_OF_YEAR}\\s)(${YEAR})(?![\\p{L}\\p{N}]|[.,:]\\d|-(?:го|й)(?!\\p{L})|\\sг(?:од|г?\\.|(?!\\p{L})))`,
      "giu",
    ),
    (y, _y, at: number, all: string) =>
      COUNTED_NEXT.test(all.slice(at + y.length)) ? y : `${o(y, "ого")} года`,
  );
  // с 1995 по 2000, между 1995 и 2000
  t = t.replace(
    new RegExp(
      `(?<=(?:^|[^\\p{L}])с\\s)(${YEAR})(\\s(?:по|до)\\s)(${YEAR})(?![\\p{N}]|[.,:]\\d|\\sг(?:од|г?\\.|(?!\\p{L})))`,
      "giu",
    ),
    (_s, a, mid: string, b) =>
      `${o(a, "ого")}${mid}${o(b, /по/i.test(mid) ? "ый" : "ого")}`,
  );
  t = t.replace(
    new RegExp(`(?<=(?:^|[^\\p{L}])с\\s)(${YEAR})(?=\\s(?:по|до)\\s)`, "giu"),
    (y) => o(y, "ого"),
  );
  // в 1983 повторил; с 1990 работает; к 2030; в 1927—1945 возглавлял
  t = t.replace(
    new RegExp(
      `(?<=(?:^|[^\\p{L}\\p{N}-])(в|во|с|со|до|после|к|от)\\s)(${YEAR})(?:(\\s?[–—-]\\s?|\\sи\\s)(${YEAR}|\\d\\d))?(?![\\p{L}\\p{N}%]|[.,:/-]\\d|-(?:му|го|м|й|х|е)(?!\\p{L})|\\s?[%°$€£¥₽])`,
      "giu",
    ),
    (
      s,
      p: string,
      y: string,
      sep: string | undefined,
      z: string | undefined,
      at: number,
      all: string,
    ) => {
      const after = all.slice(at + s.length);
      const into = /^во?$/i.test(p);
      if (COUNTED_NEXT.test(after)) return s;
      // "до 2000" and "от 1500" are as often amounts.
      if (!into && !/^[ск]/i.test(p) && Number(y) % 100 === 0) return s;
      if (
        !into &&
        (Number(y) < 1700 || Number(y) % 50 === 0) &&
        !PLAIN_NEXT.test(after)
      )
        return s;
      if (/^от$/i.test(p) && /^\sдо\s/.test(after)) return s;
      const form = into ? "ом" : /^к$/i.test(p) ? "ому" : "ого";
      return `${o(y, form)}${z ? `${/и/.test(sep!) ? sep : " – "}${o(z, form)}` : ""}`;
    },
  );
  return t;
}

// ---- days and clock times ----

/** The day of a date: "пятого мая", but "сегодня пятое мая", "к пятому мая", "на пятое мая". */
function dayForm(before: string, after: string): string {
  let t = before;
  for (
    let i = 0;
    i < 4 && /\d(?:,\s|\s(?:и|или)\s|\s?[–—-]\s?|\s\($)$/u.test(t);
    i++
  )
    t = t.replace(/\d+(?:,\s|\s(?:и|или)\s|\s?[–—-]\s?|\s\($)$/u, "");
  if (/(?:^|[^\p{L}])к\s$/iu.test(t)) return "ому";
  if (/(?:^|[^\p{L}])(?:между|перед)\s$/iu.test(t)) return "ым";
  if (
    /(?:^|[^\p{L}])(?:сегодня|завтра|вчера|послезавтра|наступи(?:т|ло)|на|по|за|под|через)\s(?:[–—-]\s)?$/iu.test(
      t,
    )
  )
    return "ое";
  // "8 марта — праздник"
  if (/(?:^|[.!?]\s+)$/.test(t) && /^\s[–—-]\s/.test(after)) return "ое";
  // "Срок подачи — 15 мая." names the date; "(1772 — 19 октября 1836)" does not.
  if (
    /\p{Ll}\s[–—]\s$/u.test(t) &&
    /^(?:\s\d{4}(?:\sг(?:ода|\.))?)?\s*[.!?]?\s*$/u.test(after)
  )
    return "ое";
  return "ого";
}
const MONTH_AFTER = new RegExp(`^\\s${MONTH}(?!\\p{L})`, "iu");
function days(text: string): string {
  // 1–9 мая, с 1 по 9 мая, 1, 2 и 3 мая, 6 (18) мая: every day of the list
  const list = new RegExp(
    `(?<![\\p{L}\\p{N}.,:/-])(\\d{1,2}(?:(?:,\\s|\\s(?:и|или|по|до|на)\\s|\\s?[–—-]\\s?|\\s\\()\\d{1,2}\\)?)*)(?=\\s(${MONTH})(?!\\p{L}))`,
    "giu",
  );
  let t = text.replace(list, (s, _l, _m, at: number, all: string) => {
    const ds = s.match(/\d+/g)!.map(Number);
    if (ds.some((d) => d < 1 || d > 31)) return s;
    const after = all.slice(at + s.length).replace(MONTH_AFTER, "");
    const first = dayForm(all.slice(0, at), after);
    return s
      .replace(/(\d)\s?[–—-]\s?(?=\d)/g, ds.length === 2 ? "$1 – " : "$1 – ")
      .replace(/\d+/g, (d, i: number, whole: string) =>
        ordinal(
          Number(d),
          /\s(?:по|на)\s$/i.test(whole.slice(0, i)) ? "ое" : first,
        ),
      );
  });
  // "с 1 мая по 9 июня": the second day has its own month and «по» in front, so dayForm sees it.
  t = t.replace(
    new RegExp(
      `(?<=(?<!\\p{L})${MONTH}\\s)(${YEAR})(?![\\p{L}\\p{N}]|[.,]\\d|\\sг(?:од|г?\\.|(?!\\p{L})))`,
      "giu",
    ),
    (y) => `${ordinal(Number(y), "ого")} года`,
  );
  return t;
}

const clock = (h: number, min: number, c: Case): string =>
  min === 0
    ? h === 1
      ? HOUR.sg["ngdaip".indexOf(c)]!
      : `${cardinalIn(h, c)} ${counted(h, HOUR, c)}`
    : `${h === 1 ? HOUR.sg["ngdaip".indexOf(c)] : cardinalIn(h, c)} ${min < 10 ? "ноль " : ""}${cardinalIn(min, c)}`;
function time(h: number, min: number, c: Context): string {
  const where = asked(c.before);
  return clock(
    h,
    min,
    where === "g" || where === "c"
      ? "g"
      : where === "d" || where === "i"
        ? where
        : "n",
  );
}

const DIGITS = "ноль один два три четыре пять шесть семь восемь девять".split(
  " ",
);
const spell = (s: string) => [...s].map((d) => DIGITS[Number(d)]!).join(" ");
/** 8 (800) 555-35-35, +7 912 345 67 89 */
const phoneNumbers = (text: string): string =>
  text.replace(
    /(?<![\p{L}\p{N}+.,-])(\+7|8)[ \u00a0-]?\(?(\d{3})\)?[ \u00a0-]?(\d{3})[ \u00a0-]?(\d{2})[ \u00a0-]?(\d{2})(?![\p{L}\p{N}]|[.,-]\d)/gu,
    (s, first: string, ...g: string[]) =>
      /^8\d{10}$/.test(s) || /[^\d]/.test(s)
        ? `${first === "8" ? "восемь" : "плюс семь"}, ${g.slice(0, 4).map(spell).join(", ")}`
        : s,
  );

const LANG: Language = {
  thousands: "",
  cardinal: (n, c) => whole(n, c),
  decimal: (w, digits, mark, c) => {
    const where = asked(c.before);
    const { adj, noun } = phrase(c.after);
    // "в 1,5 раза", "около 1,5 часов"
    if (w === 1 && digits === "5" && noun && !adj)
      return where === "g" || /(?:ов|ев|ей|ам|ах|ами)$/u.test(noun)
        ? "полутора"
        : /[ыи]$/u.test(noun)
          ? "полторы"
          : /[ая]$/u.test(noun)
            ? "полтора"
            : "одна целая и пять десятых";
    const kase: Case =
      where === "g" || where === "c"
        ? "g"
        : where === "" || where === "v" || where === "a"
          ? where === ""
            ? "n"
            : "a"
          : where;
    const said = mark === "," ? decimalIn(w, digits, kase) : null;
    return (
      said ??
      `${cardinalIn(w, "n")} ${mark === "." ? "точка" : "запятая"} ${digits.startsWith("0") || digits.length > 3 ? [...digits].map((d) => DIGITS[Number(d)]!).join(" ") : cardinalIn(Number(digits), "n")}`
    );
  },
  digits: DIGITS,
  minus: "минус",
  plus: "плюс",
  equals: "равно",
  to: "-",
  ratio: " ",
  and: "и",
  date: (d, m, y, c) =>
    `${ordinal(d, dayForm(c.before, c.after))} ${MONTHS[m - 1]}${y ? ` ${ordinal(y, "ого")}${/^\s*г(?:ода|\.)/u.test(c.after) ? "" : " года"}` : ""}`,
  time,
  // Prices, units and percentages have been read by amounts().
  currencies: { "₽": { forms: ["рубль"], minor: null } },
  moneyAnd: " ",
  scales: "миллион",
  scaleOf: () => " ",
  units: { км: { forms: ["километр"] } },
  percent: () => "процентов",
  degrees: { forms: ["градусов"] },
  celsius: "Цельсия",
  fahrenheit: "Фаренгейта",
  form: (f) => f[0]!,
};

/** "М., 1998. — 352 с." */
const pages = (text: string): string =>
  text.replace(
    /(?<=[–—-]\s)(\d{2,4})\sс\.(?=\s*(?:$|\p{Lu}|[:;(–—«-]))/gu,
    (_s, n: string) =>
      `${n} ${["страница", "страницы", "страниц"][few(Number(n))]}.`,
  );
const ABBR: [RegExp, string][] = [
  [/(?<=\d)\s?л\.\s?с\.(?=\s*(?:$|\p{Lu}))/gu, " лс."],
  [/(?<=\d)\s?л\.\s?с\.?(?!\p{L})/gu, " лс"],
  [/(?<!\p{L})т\.\s?е\./gu, "то есть"],
  [/(?<!\p{L})т\.\s?к\./gu, "так как"],
  [/(?<!\p{L})и\sт\.\s?д\.(?=\s+\p{Ll}|,)/gu, "и так далее"],
  [/(?<!\p{L})и\sт\.\s?д\./gu, "и так далее."],
  [/(?<!\p{L})и\sт\.\s?п\.(?=\s+\p{Ll}|,)/gu, "и тому подобное"],
  [/(?<!\p{L})и\sт\.\s?п\./gu, "и тому подобное."],
  [/(?<!\p{L})и\sдр\.(?=\s+\p{Ll}|,)/gu, "и другие"],
  [/(?<!\p{L})до\sн\.\s?э\./gu, "до нашей эры"],
  [/(?<=(?:^|\s)на\s)ул\.(?=\s)/giu, "улице"],
  [/(?<!\p{L})ул\.(?=\s)/gu, "улица"],
  [/(?<=(?:^|\s)на\s)пр\.(?=\s)/giu, "проспекте"],
  [/(?<!\p{L})д\.\s?(?=\d)/gu, "дом "],
  [/(?<!\p{L})кв\.\s?(?=\d)/gu, "квартира "],
  [/(?<!\p{L})(?:[Сс]тр|[Сс])\.\s?(?=\d)/gu, "страница "],
  // "2-е изд.", "в 5 т."
  [/(?<=\d(?:-е)?\s)изд\.(?=\s+\p{Ll}|,)/gu, "издание"],
  [/(?<=\d(?:-е)?\s)изд\./gu, "издание."],
  [
    /(?<=(?:^|\s)[Вв]\s\d+(?:-(?:ти|и|х|ми))?\s)т(?:омах)?\.(?=\s+[\p{Ll}(/–—]|,)/gu,
    "томах",
  ],
  [/(?<=(?:^|\s)в\s\d+(?:-(?:ти|и|х|ми))?\s)т\./giu, "томах."],
  [/(?<=\d)\sгг\.(?=\s(?:до\s)?н\.\s?э)/gu, " годы"],
  [/(?<=(?:^|\s)в\s\d{4}-х)\sгг\./giu, " годах"],
  [/(?<=\d-х)\sгг\./gu, " годов"],
  [/(?<=(?:год|годы)\s)н\.\s?э\./gu, "нашей эры"],
  [/(?<=(?:^|\s)в\s)г\.(?=\s\p{Lu})/giu, "городе"],
  [/(?<!\p{L})г\.(?=\s?\p{Lu}\p{Ll})(?<!\d\s?г\.)/gu, "город"],
  [/(?<!\p{L})им\.(?=\s)/gu, "имени"],
  [/(?<!\p{L})напр\./gu, "например"],
  [/(?<!\p{L})тел\.(?=\s?[\d+:(])/giu, "телефон"],
  [/№\s?(?=\d)/gu, "номер "],
];

const PREPOSITION_P = /(?:^|[^\p{L}])(?:в|во|на|о|об|при)\s$/iu;
const PREPOSITION =
  /(?:^|[^\p{L}])(?:в|во|на|о|об|при|из|с|со|от|до|к|для|у|около|после|между|перед|над|под|за)\s$/iu;
/** 5-й, 3-я, 2-го … with an ending written out. */
function ordinals(text: string): string {
  const FORM: Record<string, string> = {
    й: "ый",
    ый: "ый",
    ой: "ый",
    ий: "ый",
    я: "ая",
    ая: "ая",
    го: "ого",
    ого: "ого",
    его: "ого",
    му: "ому",
    ому: "ому",
    м: "ом",
    ом: "ом",
    ем: "ом",
    ым: "ым",
    ю: "ую",
    ую: "ую",
    ое: "ое",
    ые: "ые",
    ых: "ых",
    ми: "ыми",
    ыми: "ыми",
  };
  return text.replace(
    /(?<![\p{L}\p{N}.,])(\d{1,4})-(ый|ой|ий|ая|ого|его|ому|ом|ем|ым|ыми|ые|ых|ую|ое|ми|го|му|й|я|м|ю|е)(?!\p{L})/gu,
    (_s, n, e: string, at: number, all: string) => {
      // "на 3-м и 2-м Украинских фронтах": the preposition holds for both.
      let before = all.slice(0, at);
      for (let i = 0; i < 4 && /\d-\p{L}+(?:,|\sи|\sили)\s$/u.test(before); i++)
        before = before.replace(/\d+-\p{L}+(?:,|\sи|\sили)\s$/u, "");
      const words =
        /^\S+((?:\s\p{L}+){0,2})/u
          .exec(all.slice(at))?.[1]
          ?.toLowerCase()
          .split(/\s/)
          .slice(1) ?? [];
      const noun = words[0] ?? "";
      let form = FORM[e] ?? "ое";
      // "в 5-й квартире", "бойцы 5-й армии": the short -й stands for -ой as well.
      if (
        e === "й" &&
        ((PREPOSITION.test(before) && /(?:е|и|ы|ой|ей)$/u.test(noun)) ||
          /(?:ской|цкой|ной|вой|тии|мии|зии|рии|лии|ады|оты|уппы|олы|ины)$/u.test(
            noun,
          ))
      )
        form = "ой";
      if (e === "м")
        form = PREPOSITION_P.test(before)
          ? "ом"
          : /(?:^|[^\p{L}])(?:с|со|над|под|за|перед|между)\s$/iu.test(before) ||
              (/(?:ом|ем|ым|им)$/u.test(noun) &&
                !/(?:е|у)$/u.test(words[1] ?? ""))
            ? "ым"
            : "ом";
      if (e === "е")
        form =
          /(?:ы|[^с]ти|ки|ги|ые|[^н]ие)$/u.test(noun) &&
          !/(?:^|\s)(?:изд|место)/u.test(noun)
            ? "ые"
            : "ое";
      return ordinal(Number(n), form);
    },
  );
}

const ONES = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];
const toRoman = (n: number): string =>
  "X".repeat(Math.floor(n / 10)) + ONES[n % 10]!;
const TSARS: [RegExp, string][] = [
  [/^(?:Екатерина|Елизавета|Анна|Мария|Виктория)$/u, "ая"],
  [/^(?:Екатерин|Елизавет|Анн|Мари|Виктори)(?:ы|е|и)$/u, "ой"],
  [/^(?:Екатерин|Елизавет|Анн)у$/u, "ую"],
  [
    /^(?:П[её]тр|Иван|Александр|Николай|Павел|Людовик|Карл|Генрих|Фридрих|Вильгельм|Филипп|Людвиг|Наполеон|Бенедикт|Лев|Василий)$/u,
    "ый",
  ],
  [
    /^(?:Петр|Иван|Александр|Никола|Павл|Людовик|Карл|Генрих|Фридрих|Вильгельм|Филипп|Наполеон|Васили)(?:а|я)$/u,
    "ого",
  ],
  [
    /^(?:Петр|Иван|Александр|Никола|Павл|Людовик|Карл|Генрих|Фридрих|Вильгельм|Филипп|Наполеон|Васили)(?:у|ю)$/u,
    "ому",
  ],
  [
    /^(?:Петр|Иван|Александр|Никола|Павл|Людовик|Карл|Генрих|Фридрих|Вильгельм|Филипп|Наполеон|Васили)(?:ом|ем)$/u,
    "ым",
  ],
  [
    /^(?:Петр|Иван|Александр|Никола|Павл|Людовик|Карл|Генрих|Фридрих|Вильгельм|Филипп|Наполеон|Васили)(?:е|и)$/u,
    "ом",
  ],
];
function romans(text: string): string {
  return (
    text
      // "19 века" is a century; "3 века" may be three of them.
      .replace(
        /(?<![\p{L}\p{N}.,])([5-9]|1\d|2[01])(?=\s(?:век(?:а|е|у|ом)?(?!\p{L})|в\.(?:\s|,|\)|$)))/gu,
        (_s, n) => toRoman(Number(n)),
      )
      .replace(
        /(?<![\p{L}\p{N}.,])((?:[1-9]|1\d|2[01])(?:\s?[–—-]\s?|\sи\s))((?:[1-9]|1\d|2[01]))(?=\s(?:вв\.|век(?:а|ах|ов)))/gu,
        (_s, a: string, b: string) =>
          (a + b).replace(/\d+/g, (d) => toRoman(Number(d))),
      )
      .replace(
        /(?<![\p{L}\p{N}])[IVX]+(?:(?:,|\sи|\s?[–-])\s?[IVX]+)+(?=\s?(?:век(ах|ов|а|е)))/gu,
        (s, end: string) =>
          s.replace(/[IVX]+/g, (r) => {
            const n = roman(r);
            return n
              ? ordinal(n, end === "а" ? "ый" : end === "ов" ? "ого" : "ом")
              : r;
          }),
      )
      .replace(
        /(?<![\p{L}\p{N}])([IVX]+)\s(век(?:а|е|у|ом)?|в\.)(?!\p{L})/gu,
        (s, r, w: string, at: number, all: string) => {
          const n = roman(r);
          if (!n) return s;
          const word =
            w === "в."
              ? /(?<!\p{L})в\s$/iu.test(all.slice(0, at))
                ? "веке"
                : "века"
              : w;
          const form =
            { век: "ый", века: "ого", веке: "ом", веку: "ому", веком: "ым" }[
              word
            ] ?? "ый";
          return `${ordinal(n, form)} ${word}`;
        },
      )
      .replace(
        /(?<!\p{L})(\p{Lu}\p{Ll}+)\s([IVX]+)(?![\p{L}\p{N}])/gu,
        (s, name, r) => {
          const n = roman(r);
          const form = TSARS.find(([re]) => re.test(name))?.[1];
          return n && form
            ? `${name} ${ordinal(n, form).replace(/^./, (c) => c.toUpperCase())}`
            : s;
        },
      )
  );
}

/** II степени, XX съезд, XV Олимпийские игры: a Roman numeral agrees like an ordinal. */
const romanOrdinals = (text: string): string =>
  text.replace(
    /(?<![\p{L}\p{N}.-])([IVX]+)(?=\s\p{L}{3,})/gu,
    (s, r: string, at: number, all: string) => {
      const n = roman(r);
      if (!n) return s;
      const p = phrase(all.slice(at + s.length));
      const plural = /(ые|ие|ых|их|ым|им|ыми|ими)$/u.exec(p.adj)?.[1];
      if (plural && r.length > 1) return ordinal(n, plural.replace(/^и/, "ы"));
      const form = ordinalForm(p, asked(all.slice(0, at)));
      return form ? ordinal(n, form) : s;
    },
  );

export function normalizeRu(input: string): string {
  let t = input;
  // 400 г. до н. э.
  t = t.replace(
    /(?<![\p{L}\p{N}.,])(\d{1,4})(?:\sгг?\.)?\s(до\s)?н\.\s?э(?:\.(?=\s*\p{Ll}|,))?/gu,
    (_s, y, bc: string | undefined, at: number, all: string) => {
      const p = previousWord({ before: all.slice(0, at), after: "" });
      const [form, word] = /^(?:с|до|от|после|около|из)$/iu.test(p)
        ? ["ого", "года"]
        : /^в$/iu.test(p)
          ? ["ом", "году"]
          : ["ый", "год"];
      return `${ordinal(Number(y), form!)} ${word} ${bc ?? ""}нашей эры`;
    },
  );
  // 2004г: glued, and too odd a number for a weight.
  t = t.replace(
    /(?<![\p{L}\p{N}.,])(1[7-9]\d\d|20\d\d)г\.?(?!\p{L})/gu,
    (s, y: string) => (Number(y) % 100 ? `${y} г.` : s),
  );
  t = abbreviations(pages(t), ABBR)
    // One kind of dash between numbers: 14 -15, 1951 — 1952.
    .replace(/(?<=\d)(?:\s-|\s?—\s?)(?=\d)/g, "–");
  // 5 янв., 220 х 297
  t = t
    .replace(
      /(?<=(?<![\p{L}\p{N}.,])\d{1,2}\s)(янв|фев|мар|апр|июн|июл|авг|сен|окт|ноя|дек)(?:[а-я]{0,2})\.(?!\p{L})/giu,
      (s, m: string, at: number, all: string) =>
        `${MONTHS.find((x) => x.startsWith(m.toLowerCase()))}${/^\s*(?:$|\p{Lu})/u.test(all.slice(at + s.length)) ? "." : ""}`,
    )
    .replace(/(?<=\d)\s?[хx×]\s?(?=\d)/gu, " на ");
  t = t.replace(/(?<![\p{L}\p{N}.,/])24\/7(?![\p{N}/])/gu, "24 на 7");
  t = t
    // Seasons: "2012/13", "2000/2001"
    .replace(
      /(?<![\p{L}\p{N}.,/])((?:19|20)\d{2})\/((?:19|20)?\d{2})(?![\p{N}/]|[.,]\d)/gu,
      "$1 — $2",
    )
    // "передач 1-й программы": a genitive, so not "первый".
    .replace(
      /(?<![\p{L}\p{N}.,/–—-])(\d{1,3})-й(?=\s(?:\p{L}+ой\s)?(?:программы|степени|группы|категории|очереди|партии|серии|части|половины|линии|дивизии|армии|бригады|роты|квартиры|школы|главы|минуты|недели|страницы|книги)(?!\p{L}))/gu,
      (_s, n: string) => ordinal(Number(n), "ой"),
    )
    .replace(
      /(?<=\d\s?)чел\.?\s?\/\s?(?:км\s?²|кв\.\s?км)/gu,
      "чел на квадратный километр",
    )
    // "к 04:00 часам", "в 2-х км", "на 3—4-х стендах"
    .replace(/(?<=\d:\d{2})\sчас(?:ов|а|ам|у)?(?!\p{L})/gu, "")
    .replace(
      /(?<=(?<![\p{L}\p{N}.,])\d{1,3})-(?:х|ти|и|ми)(?=\s(?:км|м|см|мм|кг|г|л|га|т|тыс\.|млн|%)(?!\p{L}))/gu,
      "",
    )
    .replace(
      /(?<=(?<![\p{L}\p{N}.,])\d{1,2}\s?[–—-]\s?\d{1,2})-(?:х|ти)(?!\p{L})/gu,
      "",
    );
  t = days(phoneNumbers(t));
  t = years(glued(forgotten(t)));
  t = romanOrdinals(romans(ordinals(t)));
  t = fractions(amounts(t));
  t = t.replace(/(?<![\p{L}\p{N}])\+(?=\d{1,3}(?!\d|[ ()-]\d))/gu, "плюс ");
  t = t.replace(
    // "1846–1924", "150–310": long numbers get a pause, "2–3" stays "два-три".
    /(?<![\p{L}\p{N}.,:–—-])(\d{3,})\s?[–—-]\s?(\d{3,})(?![\p{N}–—-]|[.,:]\d)/gu,
    (s, a: string, b: string) => (Number(a) < Number(b) ? `${a} — ${b}` : s),
  );
  return (
    numbers(t, LANG)
      // во втором, со второго, ко второму, со ста
      .replace(
        /(?<![\p{L}-])([вскВСК])(?=[ \u00a0]втор(?:ого|ой|ом|ому|ую|ым|ых|ыми|ые|ая|ое)(?!\p{L}))/gu,
        "$1о",
      )
      .replace(/(?<![\p{L}-])([сС])(?=[ \u00a0]ста(?!\p{L}))/gu, "$1о")
  );
}
