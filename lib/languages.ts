export type Language = {
  code: string;       // translation API code (ISO 639-1)
  speechTag: string;  // BCP-47 tag for SpeechRecognition / SpeechSynthesis
  label: string;
  native: string;
};

export const LANGUAGES: Language[] = [
  { code: "ur", speechTag: "ur-PK", label: "Urdu", native: "اردو" },
  { code: "en", speechTag: "en-US", label: "English", native: "English" },
  { code: "hi", speechTag: "hi-IN", label: "Hindi", native: "हिन्दी" },
  { code: "ar", speechTag: "ar-SA", label: "Arabic", native: "العربية" },
  { code: "es", speechTag: "es-ES", label: "Spanish", native: "Español" },
  { code: "fr", speechTag: "fr-FR", label: "French", native: "Français" },
  { code: "de", speechTag: "de-DE", label: "German", native: "Deutsch" },
  { code: "zh", speechTag: "zh-CN", label: "Chinese", native: "中文" },
  { code: "tr", speechTag: "tr-TR", label: "Turkish", native: "Türkçe" },
  { code: "pa", speechTag: "pa-IN", label: "Punjabi", native: "پنجابی" },
];

export function findLanguage(code: string): Language {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[1];
}
