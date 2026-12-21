// Bangla (০-৯), Arabic-Indic (٠-٩) and Persian (۰-۹) digits → 0-9.
// Phone links and duplicate checks need Western digits even when the card was in Bangla or Arabic.
const RANGES = [0x09e6, 0x0660, 0x06f0];

export function toWesternDigits(text: string): string {
  return text.replace(/[\u09e6-\u09ef\u0660-\u0669\u06f0-\u06f9]/g, (ch) => {
    const code = ch.charCodeAt(0);
    const zero = RANGES.find((z) => code >= z && code <= z + 9)!;
    return String(code - zero);
  });
}
