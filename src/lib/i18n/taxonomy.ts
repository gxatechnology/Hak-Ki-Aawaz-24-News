export type UiLocale = "hi" | "en";

export const CATEGORY_HINDI_NAMES: Record<string, string> = {
  politics: "राजनीति",
  national: "राष्ट्रीय",
  international: "अंतरराष्ट्रीय",
  crime: "अपराध",
  sports: "खेल",
  business: "व्यापार",
  entertainment: "मनोरंजन",
  education: "शिक्षा",
  health: "स्वास्थ्य",
  technology: "तकनीक",
  lifestyle: "जीवनशैली",
  religion: "धर्म व आस्था",
  editorial: "संपादकीय",
  breaking: "ब्रेकिंग",
  latest: "ताज़ा खबरें",
  videos: "वीडियो",
  placement: "रोज़गार व प्लेसमेंट",
  "delhi-ncr": "दिल्ली NCR",
  haryana: "हरियाणा",
  "north-india": "उत्तर भारत",
  "himachal-pradesh": "हिमाचल प्रदेश",
  chandigarh: "चंडीगढ़",
  punjab: "पंजाब",
  "madhya-pradesh": "मध्य प्रदेश",
  "utter-pardesh": "उत्तर प्रदेश",
  "uttar-pradesh": "उत्तर प्रदेश",
  rajasthan: "राजस्थान",
  uttarakhand: "उत्तराखंड",
  "jammu-kashmir": "जम्मू-कश्मीर",
  bihar: "बिहार",
  maharashtra: "महाराष्ट्र",
  gurugram: "गुरुग्राम",
  rohtak: "रोहतक",
  panchkula: "पंचकूला",
  faridabad: "फरीदाबाद",
  noida: "नोएडा",
  ghaziabad: "गाजियाबाद",
  sonipat: "सोनीपत",
  panipat: "पानीपत",
  hisar: "हिसार",
  karnal: "करनाल",
  ambala: "अंबाला",
  rewari: "रेवाड़ी",
  jhajjar: "झज्जर",
};

export function getHindiLabel(slug: string, fallbackName: string): string {
  return CATEGORY_HINDI_NAMES[slug.toLowerCase()] || fallbackName;
}

export function pickLocalizedName(
  item: { slug: string; name: string; hindiName?: string | null },
  locale: UiLocale
): string {
  if (locale === "en") return item.name;
  return item.hindiName?.trim() || CATEGORY_HINDI_NAMES[item.slug.toLowerCase()] || item.name;
}
