import { describe, expect, it } from "vitest";
import { normalize, normalizeEn } from "../../src/core/normalize";
import {
  decimalToWords,
  intToOrdinal,
  intToWords,
  yearToWords,
} from "../../src/core/normalize/numbers";

describe("number words", () => {
  it.each([
    [0, "zero"],
    [7, "seven"],
    [13, "thirteen"],
    [21, "twenty-one"],
    [100, "one hundred"],
    [101, "one hundred one"],
    [1234, "one thousand two hundred thirty-four"],
    [1000000, "one million"],
    [2500300, "two million five hundred thousand three hundred"],
    [-5, "minus five"],
  ])("%s -> %s", (n, w) => expect(intToWords(n)).toBe(w));

  it.each([
    [1, "first"],
    [2, "second"],
    [3, "third"],
    [4, "fourth"],
    [5, "fifth"],
    [8, "eighth"],
    [9, "ninth"],
    [12, "twelfth"],
    [20, "twentieth"],
    [21, "twenty-first"],
    [30, "thirtieth"],
    [100, "one hundredth"],
    [103, "one hundred third"],
  ])("ordinal %s -> %s", (n, w) => expect(intToOrdinal(n)).toBe(w));

  it.each([
    [1999, "nineteen ninety-nine"],
    [2000, "two thousand"],
    [2005, "two thousand five"],
    [2026, "twenty twenty-six"],
    [1905, "nineteen oh five"],
    [1900, "nineteen hundred"],
  ])("year %s -> %s", (y, w) => expect(yearToWords(y)).toBe(w));

  it("reads decimals digit by digit", () =>
    expect(decimalToWords("3.14")).toBe("three point one four"));
});

describe("normalizeEn", () => {
  const cases: [string, string][] = [
    ["I have 3 apples", "I have three apples"],
    [
      "There are 1,234 items",
      "There are one thousand two hundred thirty-four items",
    ],
    ["Pi is 3.14", "Pi is three point one four"],
    ["It is -5 degrees", "It is minus five degrees"],
    ["50% of 200", "fifty percent of two hundred"],
    ["the 1st, 2nd and 23rd", "the first, second and twenty-third"],
    ["It costs $5", "It costs five dollars"],
    ["It costs $1", "It costs one dollar"],
    ["It costs $5.50", "It costs five dollars fifty cents"],
    ["£2 and €1.01", "two pounds and one euro one cent"],
    ["$2.5 million", "two point five million dollars"],
    ["Meet at 3:30 pm", "Meet at three thirty p m"],
    ["Meet at 3:05 AM", "Meet at three oh five a m"],
    ["Meet at 3 pm", "Meet at three p m"],
    [
      "On 2026-12-11 we ship",
      "On December eleventh, twenty twenty-six we ship",
    ],
    [
      "On Dec 11, 2026 we ship",
      "On December eleventh, twenty twenty-six we ship",
    ],
    ["Born on March 3rd", "Born on March third"],
    [
      "In 1999 and since 2005",
      "In nineteen ninety-nine and since two thousand five",
    ],
    [
      "It is 5 km away, 1 km, 12GB",
      "It is five kilometers away, one kilometer, twelve gigabytes",
    ],
    ["Mr. Smith and Dr. Jones", "Mister Smith and Doctor Jones"],
    ["cats vs. dogs", "cats versus dogs"],
    ["fruit, e.g. apples, etc.", "fruit, for example apples, et cetera"],
    ["No. 5 wins", "number five wins"],
    ["Tom & Jerry", "Tom and Jerry"],
    ["Room 007", "Room zero zero seven"],
    ["Call 555-1234", "Call five five five, one two three four"],
    [
      "Call (555) 123-4567.",
      "Call five five five, one two three, four five six seven.",
    ],
    [
      "The shop opens Mon–Fri from 8:00 to 17:30.",
      "The shop opens Monday to Friday from eight o'clock to seventeen thirty.",
    ],
    ["Open 9:00-17:05", "Open nine o'clock to seventeen oh five"],
    ["Open 9am-5pm", "Open nine a m to five p m"],
    [
      "The launch is on 03/14/2027",
      "The launch is on March fourteenth, twenty twenty-seven",
    ],
    ["On 25/12/2026", "On December twenty-fifth, twenty twenty-six"],
    ["In the 1980s and '90s", "In the nineteen eighties and nineties"],
    ["the 1900s, the 2020s", "the nineteen hundreds, the twenty twenties"],
    ["2-3 days", "two to three days"],
    ["pages 10–12", "pages ten to twelve"],
    ["from 2019-2024", "from twenty nineteen to twenty twenty-four"],
    ["They won 3-2", "They won three-two"],
    ["$5-$10", "five dollars to ten dollars"],
    ["1/2 cup, 3/4 full", "one half cup, three quarters full"],
    ["Version 2.0.1", "Version two point zero point one"],
    ["We are #1", "We are number one"],
    ["-5°C outside", "minus five degrees Celsius outside"],
    [
      "It is 2 mi. from here, 20min, 6 ft",
      "It is two miles from here, twenty minutes, six feet",
    ],
    ["80 km/h", "eighty kilometers per hour"],
    [
      "St. James St. is near Baker St.",
      "Saint James Street is near Baker Street.",
    ],
    ["Send it by Fri.", "Send it by Friday."],
    ["The sun sat on Mon ami", "The sun sat on Mon ami"],
    [
      "A 16:9 screen, 1:23:45",
      "A sixteen:nine screen, one:twenty-three:forty-five",
    ],
  ];
  it.each(cases)("%s", (input, expected) => {
    expect(normalizeEn(input)).toBe(expected);
  });

  it("leaves text without numbers untouched", () => {
    const t = "Nothing to change here, really.";
    expect(normalizeEn(t)).toBe(t);
  });

  it("reads a slash date whose day and month cannot be told apart as written", () => {
    expect(normalizeEn("on 11/12/2026")).toBe(
      "on eleven twelve twenty twenty-six",
    );
  });

  it("picks the rules by language; a language without rules passes through", () => {
    expect(normalize("Es kostet 5 Euro", "de")).toBe("Es kostet fünf Euro");
    expect(normalize("Stojí to 5 eur", "cs")).toBe("Stojí to 5 eur");
    expect(normalize("It costs $5", "en-GB")).toBe("It costs five dollars");
    expect(normalize("It costs $5")).toBe("It costs five dollars");
  });
});
