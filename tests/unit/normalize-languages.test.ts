// Numbers, dates, times, prices, ordinals and abbreviations in the ten tested languages. The sentences
// are not the ones of the language tests (data/language-tests/): those are checked at the end.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { normalize } from "../../src/core/normalize";

const CASES: Record<string, [string, string][]> = {
  es: [
    ["20 € incl. envío", "veinte euros incluido envío"],
    [
      "Quedaron 6-6 y la proporción es 3:2.",
      "Quedaron seis a seis y la proporción es tres a dos.",
    ],
    [
      "Hacia 1976 ya había 200 personas (p. 109).",
      "Hacia mil novecientos setenta y seis ya había doscientas personas (página ciento nueve).",
    ],
    ["En los siglos XI, XII y XIII", "En los siglos once, doce y trece"],
    [
      "unos 19 500 km² a 2.4 GHz",
      "unos diecinueve mil quinientos kilómetros cuadrados a dos punto cuatro gigahercios",
    ],
    [
      "Tengo 1 casa y 21 libros, 200 personas y 31 días.",
      "Tengo una casa y veintiún libros, doscientas personas y treinta y un días.",
    ],
    [
      "El 15/05/1995 nació; el 1 de mayo de 2026 cumple 31.",
      "El quince de mayo de mil novecientos noventa y cinco nació; el primero de mayo de dos mil veintiséis cumple treinta y uno.",
    ],
    [
      "Llámame al 612 34 56 78 o al +34 912 345 678.",
      "Llámame al seis uno dos, tres cuatro, cinco seis, siete ocho o al más tres cuatro, nueve uno dos, tres cuatro cinco, seis siete ocho.",
    ],
    [
      "Son las 8:30 p. m. y hace 25 °C, un 3,5 % más.",
      "Son las ocho treinta de la noche y hace veinticinco grados Celsius, un tres coma cinco por ciento más.",
    ],
    [
      "Isabel II y Carlos V. El Capítulo IV y la II Guerra Mundial.",
      "Isabel segunda y Carlos quinto. El Capítulo cuatro y la segunda Guerra Mundial.",
    ],
    [
      "Pagó 2,5 millones de euros, $1,250 y 3 €.",
      "Pagó dos coma cinco millones de euros, mil doscientos cincuenta dólares y tres euros.",
    ],
    [
      "Entre 1995 y 2000 vinieron 2-3 amigos de 9:00 a 17:30.",
      "Entre mil novecientos noventa y cinco y dos mil vinieron dos a tres amigos de nueve a diecisiete treinta.",
    ],
    [
      "El Dr. Ruiz vive en la Av. Colón n.º 5, 3.ª planta.",
      "El Doctor Ruiz vive en la Avenida Colón número cinco, tercera planta.",
    ],
    ["Usa MP3 y B2, versión 2.0.1.", "Usa MP3 y B2, versión dos cero uno."],
    ["1.250.000 personas", "un millón doscientos cincuenta mil personas"],
    ["Quedan 5.", "Quedan cinco."],
    ["Hay 10 20 30 40 cosas", "Hay diez veinte treinta cuarenta cosas"],
    [
      "612 345 678 habitantes",
      "seiscientos doce millones trescientos cuarenta y cinco mil seiscientos setenta y ocho habitantes",
    ],
  ],
  fr: [
    ["20 €, livraison incl.", "vingt euros, livraison incluse."],
    // "cetera" without accents is read "ce tra" by every voice.
    ["des photos, etc. de suspects", "des photos, et cétéra de suspects"],
    [
      "Il y a 10 000 ans, 6 000 personnes",
      "Il y a dix mille ans, six mille personnes",
    ],
    ["un score de 3:2 (p109)", "un score de trois à deux (page cent neuf)"],
    [
      "J'ai 1 pomme, 21 pages et 1 chien.",
      "J'ai une pomme, vingt et une pages et un chien.",
    ],
    [
      "Né le 15/05/1995 à 1h05.",
      "Né le quinze mai mille neuf cent quatre-vingt-quinze à une heure cinq.",
    ],
    [
      "François Ier et la Ve République au XXe siècle, Napoléon III.",
      "François premier et la cinquième République au vingtième siècle, Napoléon trois.",
    ],
    [
      "Il fait -5 °C, soit 3,14 % de moins.",
      "Il fait moins cinq degrés Celsius, soit trois virgule quatorze pour cent de moins.",
    ],
    [
      "2,5 millions d'euros, 3 000 000 € et 1 €",
      "deux virgule cinq millions d'euros, trois millions d'euros et un euro",
    ],
    [
      "Tél. +33 6 12 34 56 78",
      "téléphone plus trente-trois, six, douze, trente-quatre, cinquante-six, soixante-dix-huit",
    ],
    [
      "De 9h à 17h30, 2-3 fois, 5 min.",
      "De neuf heures à dix-sept heures trente, deux à trois fois, cinq minutes.",
    ],
    [
      "M. Dupont habite au n° 5, 2nde porte.",
      "Monsieur Dupont habite au numéro cinq, seconde porte.",
    ],
    [
      "En 1995, 80 personnes et 200 euros",
      "En mille neuf cent quatre-vingt-quinze, quatre-vingts personnes et deux cents euros",
    ],
    [
      "Le Dr Martin arrive à 0h30.",
      "Le Docteur Martin arrive à zéro heure trente.",
    ],
  ],
  de: [
    [
      "Das 11., 12. und 13. Jahrhundert (1000–1300 n. Chr.)",
      "Das elfte, zwölfte und dreizehnte Jahrhundert (eintausend bis dreizehnhundert nach Christus)",
    ],
    [
      "Es stand 3:2, siehe S. 109.",
      "Es stand drei zu zwei, siehe Seite einhundertneun.",
    ],
    [
      "Der Standard 802.11g wiegt 11 g.",
      "Der Standard achthundertzwei Punkt eins eins G wiegt elf Gramm.",
    ],
    [
      "Ich habe 1 Katze, 1 Hund und 21 Bücher.",
      "Ich habe eine Katze, ein Hund und einundzwanzig Bücher.",
    ],
    [
      "Am 15.05.1995 geboren. Der 1. Mai ist frei.",
      "Am fünfzehnten Mai neunzehnhundertfünfundneunzig geboren. Der erste Mai ist frei.",
    ],
    [
      "In der 3. Klasse, im 2. Stock, das 5. Mal, zum 3. Mal.",
      "In der dritten Klasse, im zweiten Stock, das fünfte Mal, zum dritten Mal.",
    ],
    ["Er kam 3. Dann ging er.", "Er kam drei. Dann ging er."],
    ["Ich habe nur 5. Das reicht.", "Ich habe nur fünf. Das reicht."],
    [
      "vom 3. bis 5. Oktober 2024",
      "vom dritten bis fünften Oktober zweitausendvierundzwanzig",
    ],
    [
      "Seit 1995 kostet es 3,50 €, 2,5 Mio. € oder 1 €.",
      "Seit neunzehnhundertfünfundneunzig kostet es drei Euro und fünfzig Cent, zwei Komma fünf Millionen Euro oder ein Euro.",
    ],
    [
      "Friedrich II. war König. Mit Wilhelm II. endete es. Ludwigs XIV. Hof",
      "Friedrich der Zweite war König. Mit Wilhelm dem Zweiten endete es. Ludwigs des Vierzehnten Hof",
    ],
    [
      "Um 8:05 Uhr, um 8 Uhr, um 8.30 Uhr, von 9:00-17:30 Uhr",
      "Um acht Uhr fünf, um acht Uhr, um acht Uhr dreißig, von neun Uhr bis siebzehn Uhr dreißig",
    ],
    [
      "Dr. Meier wohnt Hauptstr. 5, Tel. 030 901820.",
      "Doktor Meier wohnt Hauptstraße fünf, Telefon null drei null, neun null eins acht zwei null.",
    ],
    [
      "Der 2. Weltkrieg und der I. Weltkrieg",
      "Der zweite Weltkrieg und der erste Weltkrieg",
    ],
    [
      "-5 °C und 3,14 %",
      "minus fünf Grad Celsius und drei Komma eins vier Prozent",
    ],
    ["in den 1990er Jahren", "in den neunzehnhundertneunziger Jahren"],
    ["1.250.000 Menschen", "eine Million zweihundertfünfzigtausend Menschen"],
    ["Am 3. und 4. Mai", "Am dritten und vierten Mai"],
    [
      "Im Jahr 1250 zahlte er 1250 Gulden, 1250 € und 1.250 kg.",
      "Im Jahr zwölfhundertfünfzig zahlte er zwölfhundertfünfzig Gulden, eintausendzweihundertfünfzig Euro und eintausendzweihundertfünfzig Kilogramm.",
    ],
    [
      "Für Otto I. kam Elisabeth II. zu Besuch.",
      "Für Otto den Ersten kam Elisabeth die Zweite zu Besuch.",
    ],
  ],
  pt: [
    ["20 reais, incl. frete", "vinte reais, inclusive frete"],
    [
      "O ônibus 403 viaja no século 3 a.C.",
      "O ônibus quatrocentos e três viaja no século três antes de Cristo",
    ],
    ["O 1.000º selo", "O milésimo selo"],
    [
      "Tenho 1 casa, 2 filhas, 21 livros e 200 pessoas.",
      "Tenho uma casa, duas filhas, vinte e um livros e duzentas pessoas.",
    ],
    [
      "Nasceu em 15/05/1995, às 1h05.",
      "Nasceu em quinze de maio de mil novecentos e noventa e cinco, às uma hora e cinco minutos.",
    ],
    [
      "Isabel II e Século X, Capítulo IV.",
      "Isabel segunda e Século décimo, Capítulo quatro.",
    ],
    ["R$ 1 e R$ 2,5 milhões", "um real e dois vírgula cinco milhões de reais"],
    [
      "Das 9h às 17h30, 2-3 vezes, 3,5%",
      "Das nove horas às dezessete horas e trinta minutos, duas a três vezes, três vírgula cinco por cento",
    ],
    [
      "O Dr. Silva mora na Av. Brasil nº 5.",
      "O Doutor Silva mora na Avenida Brasil número cinco.",
    ],
    [
      "No 1º de maio de 2026, 25 °C.",
      "No primeiro de maio de dois mil e vinte e seis, vinte e cinco graus Celsius.",
    ],
    ["2.000.000 de pessoas", "dois milhões de pessoas"],
    ["1.202 pessoas", "mil duzentas e duas pessoas"],
  ],
  it: [
    [
      "Il voto è salito dell'8% e l'80% resta.",
      "Il voto è salito dell'otto per cento e l'ottanta per cento resta.",
    ],
    ["Negli anni '20", "Negli anni venti"],
    [
      "l'XI, il XII e il XIII secolo",
      "l'undicesimo, il dodicesimo e il tredicesimo secolo",
    ],
    [
      "Ho 1 casa, 1 zaino, 1 libro e 21 anni.",
      "Ho una casa, uno zaino, un libro e ventuno anni.",
    ],
    [
      "Nato il 15/05/1995 alle 13:05, l'1:30.",
      "Nato il quindici maggio millenovecentonovantacinque alle tredici e zero cinque, l'una e trenta.",
    ],
    [
      "Elisabetta II, Vittorio Emanuele II e il Capitolo IV.",
      "Elisabetta seconda, Vittorio Emanuele secondo e il Capitolo quarto.",
    ],
    [
      "L'11 settembre e l'8 marzo, 1° maggio",
      "L'undici settembre e l'otto marzo, primo maggio",
    ],
    [
      "2,5 milioni di euro, 1 €, 3,14%",
      "due virgola cinque milioni di euro, un euro, tre virgola quattordici per cento",
    ],
    [
      "Dalle 9:00 alle 17:30, ore 14.45",
      "Dalle nove alle diciassette e trenta, ore quattordici e quarantacinque",
    ],
    [
      "Il Dott. Rossi abita al n. 5.",
      "Il Dottor Rossi abita al numero cinque.",
    ],
    ["-5 °C, 100 km/h", "meno cinque gradi Celsius, cento chilometri all'ora"],
  ],
  ru: [
    [
      "к 5 книгам, с 8 книгами, с 250 рабочими местами",
      "к пяти книгам, с восемью книгами, с двумястами пятьюдесятью рабочими местами",
    ],
    ["по 40 домам и между 2 домами", "по сорока домам и между двумя домами"],
    [
      "53-летний врач ждал от 20-ти до 30-ти минут.",
      "пятидесятитрёхлетний врач ждал от двадцати до тридцати минут.",
    ],
    [
      "В 1960-х гг. и с начала 19 века",
      "В тысяча девятьсот шестидесятых годах и с начала девятнадцатого века",
    ],
    [
      "около 400 г. н. э. и позже",
      "около четырёхсотого года нашей эры и позже",
    ],
    [
      "отбывают с 06:30 до 07:30 (с 2009)",
      "отбывают с шести тридцати до семи тридцати (с две тысячи девятого)",
    ],
    [
      "У меня 21 книга, 2 стола, 1 окно, 5 рублей.",
      "У меня двадцать одна книга, два стола, одно окно, пять рублей.",
    ],
    [
      "15 мая 1995 года, 15.05.1995, сегодня 15 мая.",
      "пятнадцатого мая тысяча девятьсот девяносто пятого года, пятнадцатого мая тысяча девятьсот девяносто пятого года, сегодня пятнадцатое мая.",
    ],
    [
      "Пётр I и Екатерина II жили в XVIII веке. При Петре I.",
      "Пётр Первый и Екатерина Вторая жили в восемнадцатом веке. При Петре Первом.",
    ],
    [
      "С 1995 по 2000 год. 1995 год. К 2026 году.",
      "С тысяча девятьсот девяносто пятого по двухтысячный год. тысяча девятьсот девяносто пятый год. К две тысячи двадцать шестому году.",
    ],
    [
      "В 5 городах, около 20 человек, более 100 км.",
      "В пяти городах, около двадцати человек, более ста километров.",
    ],
    [
      "1,5 млн рублей, 3,5 %, 21 %, 1250,50 ₽",
      "одна целая и пять десятых миллиона рублей, три целых и пять десятых процента, двадцать один процент, тысяча двести пятьдесят рублей пятьдесят копеек",
    ],
    [
      "Поезд в 14:00, в 9:05.",
      "Поезд в четырнадцать часов, в девять ноль пять.",
    ],
    [
      "3-я улица, 1-го числа, 3-го мая, 90-е годы",
      "третья улица, первого числа, третьего мая, девяностые годы",
    ],
    ["-5 °C, 100 км/ч", "минус пять градусов Цельсия, сто километров в час"],
    [
      "Тел. +7 912 345-67-89",
      "телефон плюс семь, девять один два, три четыре пять, шесть семь, восемь девять",
    ],
    ["2–3 дня, 10–15 минут", "два-три дня, десять-пятнадцать минут"],
  ],
  hi: [
    ["अनुपात 3:2 है (राव, 1995).", "अनुपात तीन अनुपात दो है (राव, उन्नीस सौ पचानवे)."],
    ["1.5 लाख लोग और 2.5 करोड़", "डेढ़ लाख लोग और ढाई करोड़"],
    [
      "5:15 बजे, 5:45 बजे, 1:30 बजे, 5:10 बजे, 5:00 बजे",
      "सवा पाँच बजे, पौने छह बजे, डेढ़ बजे, पाँच बजकर दस मिनट, पाँच बजे",
    ],
    [
      "1857 में, 2026 में, 15/08/1947",
      "अठारह सौ सत्तावन में, दो हज़ार छब्बीस में, पंद्रह अगस्त उन्नीस सौ सैंतालीस",
    ],
    [
      "₹99.50 और रु. 500, 25%",
      "निन्यानवे रुपये पचास पैसे और पाँच सौ रुपये, पच्चीस प्रतिशत",
    ],
    ["वह 5वीं कक्षा में 1ला था, 3री", "वह पाँचवीं कक्षा में पहला था, तीसरी"],
    [
      "फ़ोन 98765-43210, 5 km, 3.14",
      "फ़ोन नौ आठ सात छह पाँच, चार तीन दो एक शून्य, पाँच किलोमीटर, तीन दशमलव एक चार",
    ],
    ["डॉ. राव, नं. 5, 10-15 लोग", "डॉक्टर राव, नंबर पाँच, दस से पंद्रह लोग"],
  ],
  ko: [
    [
      "5달러로 1~3마리, 10-11시에",
      "오달러로 한 마리에서 세 마리, 열 시에서 열한 시에",
    ],
    ["그는 20대라고 한다. 21 대 20", "그는 이십대라고 한다. 이십일 대 이십"],
    ["NASA와 FBI", "NASA와 에프비아이"],
    [
      "3시간 5분, 20명, 21개, 3개월, 100개",
      "세 시간 오 분, 스무 명, 스물한 개, 삼개월, 백 개",
    ],
    [
      "2026년 6월 5일, 2026-10-01",
      "이천이십육년 유월 오일, 이천이십육년 시월 일일",
    ],
    ["오후 14:30에 만나요. 12시에", "오후 십사 시 삼십 분에 만나요. 열두 시에"],
    ["1번째, 2번째, 3번 버스, 20대", "첫 번째, 두 번째, 삼번 버스, 이십대"],
    [
      "3.5%, 25°C, -5°C, 10km",
      "삼 점 오 퍼센트, 이십오 도, 영하 오 도, 십 킬로미터",
    ],
    ["1,250,000원, 5만원, 3만 원", "백이십오만 원, 오만 원, 삼만 원"],
    ["02-123-4567로 전화", "공이, 일이삼, 사오육칠로 전화"],
    ["KTX와 USB, MP3", "케이티엑스와 유에스비, MP3"],
  ],
  ja: [
    ["縦横比は3:2です。", "縦横比は3対2です。"],
    ["NASAとNHK", "NASAとエヌエイチケー"],
    [
      "7月7日、9月20日、4月に、12月25日",
      "しちがつなのか、くがつはつか、しがつに、12月25日",
    ],
    ["1995年、2026年5月15日", "千九百九十五年、二千二十六年5月15日"],
    [
      "3.5%、25℃、1,250,000円、5万円、¥980",
      "三点五パーセント、二十五度、百二十五万円、五万円、九百八十円",
    ],
    [
      "03-1234-5678に電話",
      "ゼロサン、イチニーサンヨン、ゴーロクナナハチに電話",
    ],
    ["三人と3人、15分、14:30", "三人と3人、15分、14時30分"],
    ["2026/05/01", "二千二十六年ごがつついたち"],
    ["1,250人", "千二百五十人"],
  ],
  ar: [
    [
      "لعام 2007 وفي سبتمبر 2017",
      "لعام ألفين وسبعة وفي سبتمبر ألفين وسبعة عشر",
    ],
    ["النسبة 3:2", "النسبة ثلاثة إلى اثنين"],
    ["عندي 3 سيارات و5 كتب و1 قلم", "عندي ثلاث سيارات وخمسة كتب وواحد قلم"],
    ["في 15/05/1995", "في الخامس عشر من مايو عام ألف وتسعمئة وخمسة وتسعين"],
    [
      "الساعة 14:45 والساعة 3 و9:20 و8:05",
      "الساعة الخامسة عشرة إلا ربعا والساعة الثالثة والتاسعة والثلث والثامنة وخمس دقائق",
    ],
    [
      "السعر 25 دولارا و$3 و100 كم",
      "السعر خمسة وعشرون دولارا وثلاثة دولارات ومئة كيلومتر",
    ],
    ["في عام 2026، منذ 25 سنة", "في عام ألفين وستة وعشرين، منذ خمس وعشرين سنة"],
    ["3.5% و1,250,000", "ثلاثة فاصلة خمسة بالمئة ومليون ومئتان وخمسون ألفاً"],
    ["١٥ مايو ٢٠٢٦", "الخامس عشر من مايو عام ألفين وستة وعشرين"],
  ],
};

for (const [lang, cases] of Object.entries(CASES))
  describe(`normalize ${lang}`, () => {
    it.each(cases)("%s", (typed, spoken) => {
      expect(normalize(typed, lang)).toBe(spoken);
    });
    it("leaves text without numbers alone, and is stable when run twice", () => {
      for (const [typed] of cases) {
        const once = normalize(typed, lang);
        expect(normalize(once, lang)).toBe(once);
      }
    });
    it("writes out the digits of our language test lines", () => {
      const { lines } = JSON.parse(
        readFileSync(`data/language-tests/lines.${lang}.json`, "utf8"),
      ) as { lines: { text: string }[] };
      const left = lines
        .map((l) => normalize(l.text, lang))
        .filter((t) => /\p{Nd}/u.test(t));
      // Japanese keeps small numbers with a counter: the voice reads them right.
      if (lang !== "ja") expect(left).toEqual([]);
    });
  });

/** The lines of the older accuracy labs, with the reading written down before these rules existed. */
const LAB = (["de", "es", "fr", "pt"] as const).flatMap((lang) =>
  (
    JSON.parse(readFileSync(`data/tricky/lines.${lang}.json`, "utf8")) as {
      lines: { id: string; text: string; expected: string }[];
    }
  ).lines.map((l) => [lang, l.id, l.text, l.expected] as const),
);
const bare = (s: string) =>
  s
    .toLowerCase()
    .replace(/(?<=\p{L})[-'’](?=\p{L})/gu, " ")
    .replace(/[^\p{L}\p{N} ]+/gu, "")
    .replace(/\s+/g, "");
it.each(LAB)("%s %s: %s", (lang, _id, text, expected) => {
  expect(bare(normalize(text, lang))).toBe(bare(expected));
});
