export function normalizePersianSearch(text: string): string {
  return text.normalize('NFC')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u064b-\u065f\u0670]/g, '')
    .replace(/[\s\u200c]+/g, ' ')
    .trim();
}
