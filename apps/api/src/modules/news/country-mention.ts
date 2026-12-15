// Country-mention matching for grounding news items on a country.
//
// Adapted from the worldmonitor open-source project (AGPL-3.0),
// scripts/shared/country-mention.js. Rules:
// - Display names, aliases and exclusions match on NORMALIZED text (NFKD,
//   diacritics stripped, lowercased, punctuation collapsed) on word
//   boundaries, so "Côte d'Ivoire", "Cote d'Ivoire" and "Ivory Coast" all
//   reach CI.
// - Exclusion phrases are removed before the name match so "South Sudan"
//   never grounds Sudan and "Papua New Guinea" never grounds Guinea.
import { listCountries, type Country } from "../countries/catalog";

// Names ICU renders in a form no headline uses, replaced wholesale.
const NAME_OVERRIDES: Record<string, string[]> = {
  CI: ["cote d ivoire", "ivoire coast"],
  CD: ["democratic republic of the congo", "democratic republic of congo", "dr congo", "drc", "congo kinshasa"],
  CG: ["republic of the congo", "republic of congo", "congo brazzaville"],
  MM: ["myanmar", "burma"],
  PS: ["palestinian territories", "palestine", "gaza", "west bank"],
  TR: ["turkey", "turkiye"],
  SY: ["syria", "syrian arab republic"],
  KP: ["dprk", "democratic people s republic of korea"],
  KR: ["republic of korea"],
  GB: ["uk", "britain", "great britain"],
  US: ["usa", "united states of america"],
};

// Aliases added to the display name.
const NAME_ALIASES: Record<string, string[]> = {
  AE: ["uae", "emirates"],
  CI: ["ivory coast"],
  CZ: ["czech republic"],
  NL: ["holland"],
  RU: ["russian federation"],
  SZ: ["swaziland"],
  TL: ["east timor", "timor leste"],
  VA: ["vatican", "holy see"],
};

// Phrases that contain a country name but belong to someone else; scrubbed
// from the text before that country's names are tested.
const NAME_EXCLUSIONS: Record<string, string[]> = {
  CG: ["democratic republic of the congo", "democratic republic of congo"],
  FR: ["french polynesia", "french guiana"],
  GB: ["british columbia", "british virgin islands"],
  GN: ["equatorial guinea", "papua new guinea", "guinea bissau"],
  IE: ["northern ireland", "northern irish"],
  IN: ["indian ocean"],
  KR: ["democratic people s republic of korea"],
  MX: ["new mexico"],
  SD: ["south sudan"],
  TR: ["turks and caicos"],
  WS: ["american samoa"],
};

const termsCache = new Map<string, string[]>();

/** Normalize text for mention matching: NFKD, strip diacritics, lowercase. */
export function normalizeMentionText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Build the normalized term list for a country (name + overrides + aliases). */
export function countryMentionTerms(country: Country): string[] {
  const cached = termsCache.get(country.iso2);
  if (cached) return cached;
  const terms = new Set<string>([normalizeMentionText(country.name)]);
  for (const name of NAME_OVERRIDES[country.iso2] ?? []) {
    terms.add(normalizeMentionText(name));
  }
  for (const alias of NAME_ALIASES[country.iso2] ?? []) {
    terms.add(normalizeMentionText(alias));
  }
  const result = [...terms].filter(Boolean);
  termsCache.set(country.iso2, result);
  return result;
}

/** Scrub exclusion phrases belonging to other countries from normalized text. */
function scrubExclusions(normalized: string, iso2: string): string {
  let text = normalized;
  for (const phrase of NAME_EXCLUSIONS[iso2] ?? []) {
    text = text.split(normalizeMentionText(phrase)).join(" ");
  }
  return text;
}

/** True when the headline/title text mentions the given country. */
export function mentionsCountry(text: string, iso2: string): boolean {
  const country = listCountries().find((c) => c.iso2 === iso2);
  if (!country) return false;
  const normalized = scrubExclusions(normalizeMentionText(text), iso2);
  const terms = countryMentionTerms(country);
  return terms.some((term) => {
    if (!term) return false;
    // Word-boundary match on the space-collapsed normalized text.
    const pattern = new RegExp(`(^| )${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |$)`);
    return pattern.test(normalized);
  });
}
