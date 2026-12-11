// نفس تنسيق الويب: أرقام لاتينية بفاصلة (Intl en-US)، ومش بنسيب المتصفح/النظام يغيّرها.
const formatter = new Intl.NumberFormat('en-US');

export function num(value: number): string {
  const text = Number.isFinite(value) ? formatter.format(value) : '0';
  // LRM حوالين الرقم عشان الترتيب في النص العربي ميقلبهوش
  return `\u200E${text}\u200E`;
}
