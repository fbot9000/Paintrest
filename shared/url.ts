/** The site of an address without «www.», for showing where something comes from. Returns `fallback` (the address itself) when it is not a valid URL. */
export function hostOf(url: string, fallback: string = url): string {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return fallback; }
}
