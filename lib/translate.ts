/**
 * Free, keyless translation via the MyMemory API.
 * Good enough for a live demo; it is rate-limited and not meant for production
 * scale. Swap this out for Google/Azure/DeepL Translate if you need reliability.
 */
export async function translateText(
  text: string,
  sourceCode: string,
  targetCode: string
): Promise<string> {
  if (!text.trim()) return "";
  if (sourceCode === targetCode) return text;

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      text
    )}&langpair=${sourceCode}|${targetCode}`;
    const res = await fetch(url);
    const data = await res.json();
    const translated = data?.responseData?.translatedText;
    return translated || text;
  } catch (err) {
    console.error("Translation failed", err);
    return text;
  }
}
