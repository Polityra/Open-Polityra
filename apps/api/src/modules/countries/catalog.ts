// Country catalog with bounding boxes for geo-filtering (tracking views).
//
// BBox data adapted from the worldmonitor open-source project (AGPL-3.0),
// derived from Natural Earth countries GeoJSON. BBoxes are
// [swLat, swLon, neLat, neLon] rounded to 2 decimals; antimeridian gaps are
// stripped so the box is always a simple lat/lon rectangle.
// Regenerate via scripts/gen-catalog.mjs from data/countries.json.

export interface CountryBBox {
  swLat: number;
  swLon: number;
  neLat: number;
  neLon: number;
}

export interface Country {
  iso2: string;
  name: string;
  bbox: CountryBBox;
}

interface CatalogEntry {
  iso2: string;
  name: string;
  bbox: [number, number, number, number];
}

const RAW: CatalogEntry[] = [
  { iso2: "AE", name: "United Arab Emirates", bbox: [22.62, 51.57, 26.06, 56.38] },
  { iso2: "AF", name: "Afghanistan", bbox: [29.39, 60.49, 38.47, 74.89] },
  { iso2: "AL", name: "Albania", bbox: [39.69, 19.31, 42.55, 20.97] },
  { iso2: "AM", name: "Armenia", bbox: [38.86, 43.44, 41.29, 46.6] },
  { iso2: "AO", name: "Angola", bbox: [-18.03, 11.74, -4.39, 24] },
  { iso2: "AQ", name: "Antarctica", bbox: [-90, -180, -64.38, 180] },
  { iso2: "AR", name: "Argentina", bbox: [-54.91, -73.47, -21.79, -53.67] },
  { iso2: "AT", name: "Austria", bbox: [46.42, 9.52, 49.01, 17.15] },
  { iso2: "AU", name: "Australia", bbox: [-43.63, 113.39, -10.93, 153.61] },
  { iso2: "AZ", name: "Azerbaijan", bbox: [38.43, 44.77, 41.89, 49.59] },
  { iso2: "BA", name: "Bosnia and Herzegovina", bbox: [42.56, 15.72, 45.28, 19.62] },
  { iso2: "BD", name: "Bangladesh", bbox: [21.06, 88.02, 26.42, 92.58] },
  { iso2: "BE", name: "Belgium", bbox: [49.54, 2.52, 51.38, 6.12] },
  { iso2: "BF", name: "Burkina Faso", bbox: [9.49, -5.52, 15.07, 2.39] },
  { iso2: "BG", name: "Bulgaria", bbox: [41.24, 22.35, 44.23, 28.58] },
  { iso2: "BI", name: "Burundi", bbox: [-4.45, 29.02, -2.4, 30.83] },
  { iso2: "BJ", name: "Benin", bbox: [6.21, 0.77, 12.4, 3.84] },
  { iso2: "BN", name: "Brunei", bbox: [4.02, 114, 4.89, 114.98] },
  { iso2: "BO", name: "Bolivia", bbox: [-22.83, -69.58, -9.83, -57.55] },
  { iso2: "BR", name: "Brazil", bbox: [-33.74, -73.77, 5.2, -34.8] },
  { iso2: "BT", name: "Bhutan", bbox: [26.7, 88.89, 28.34, 92.04] },
  { iso2: "BW", name: "Botswana", bbox: [-26.86, 19.98, -17.79, 29.35] },
  { iso2: "BY", name: "Belarus", bbox: [51.48, 23.49, 56.14, 32.72] },
  { iso2: "BZ", name: "Belize", bbox: [15.89, -89.24, 18.48, -88.09] },
  { iso2: "CA", name: "Canada", bbox: [41.68, -141.01, 83.05, -52.63] },
  { iso2: "CD", name: "Democratic Republic of the Congo", bbox: [-13.43, 12.21, 5.37, 31.24] },
  { iso2: "CF", name: "Central African Republic", bbox: [2.24, 14.52, 11, 27.44] },
  { iso2: "CG", name: "Republic of the Congo", bbox: [-5.02, 11.11, 3.62, 18.63] },
  { iso2: "CH", name: "Switzerland", bbox: [45.91, 6.06, 47.8, 10.45] },
  { iso2: "CI", name: "Ivory Coast", bbox: [4.35, -8.57, 10.43, -2.51] },
  { iso2: "CL", name: "Chile", bbox: [-55.63, -75.7, -17.51, -67.01] },
  { iso2: "CM", name: "Cameroon", bbox: [1.91, 8.59, 13.08, 16.2] },
  { iso2: "CN", name: "China", bbox: [18.29, 73.63, 53.55, 134.77] },
  { iso2: "CO", name: "Colombia", bbox: [-4.24, -78.83, 12.47, -66.88] },
  { iso2: "CR", name: "Costa Rica", bbox: [8.03, -85.86, 11.08, -82.57] },
  { iso2: "CU", name: "Cuba", bbox: [19.86, -84.02, 23.2, -74.27] },
  { iso2: "CY", name: "Cyprus", bbox: [34.63, 32.58, 35.19, 34.02] },
  { iso2: "CZ", name: "Czechia", bbox: [48.59, 12.34, 50.92, 18.83] },
  { iso2: "DE", name: "Germany", bbox: [47.3, 5.99, 54.9, 14.81] },
  { iso2: "DJ", name: "Djibouti", bbox: [10.97, 41.75, 12.71, 43.41] },
  { iso2: "DK", name: "Denmark", bbox: [54.81, 8.29, 57.59, 12.6] },
  { iso2: "DO", name: "Dominican Republic", bbox: [18.04, -71.91, 19.94, -68.74] },
  { iso2: "DZ", name: "Algeria", bbox: [18.98, -8.68, 37.08, 11.97] },
  { iso2: "EC", name: "Ecuador", bbox: [-4.96, -80.85, 1.43, -75.28] },
  { iso2: "EE", name: "Estonia", bbox: [57.52, 23.47, 59.63, 28.02] },
  { iso2: "EG", name: "Egypt", bbox: [21.99, 24.69, 31.66, 36.88] },
  { iso2: "EH", name: "Western Sahara", bbox: [20.77, -17.06, 27.66, -8.68] },
  { iso2: "ER", name: "Eritrea", bbox: [12.47, 36.42, 18, 43.12] },
  { iso2: "ES", name: "Spain", bbox: [36.14, -9.22, 43.71, 3.18] },
  { iso2: "ET", name: "Ethiopia", bbox: [3.46, 33.05, 14.88, 47.98] },
  { iso2: "FI", name: "Finland", bbox: [59.9, 20.62, 70.08, 31.57] },
  { iso2: "FJ", name: "Fiji", bbox: [-18.25, 177.34, -16.15, 180] },
  { iso2: "FR", name: "France", bbox: [2.11, -54.62, 51.09, 9.55] },
  { iso2: "GA", name: "Gabon", bbox: [-3.94, 8.8, 2.3, 14.5] },
  { iso2: "GB", name: "United Kingdom", bbox: [50.23, -8.16, 58.66, 1.77] },
  { iso2: "GE", name: "Georgia", bbox: [41.11, 39.99, 43.54, 46.43] },
  { iso2: "GH", name: "Ghana", bbox: [4.74, -3.26, 11.13, 1.19] },
  { iso2: "GL", name: "Greenland", bbox: [60.19, -72.78, 83.63, -11.64] },
  { iso2: "GN", name: "Guinea", bbox: [7.25, -15.02, 12.67, -7.69] },
  { iso2: "GQ", name: "Equatorial Guinea", bbox: [1, 9.41, 2.34, 11.34] },
  { iso2: "GR", name: "Greece", bbox: [34.93, 20, 41.71, 26.64] },
  { iso2: "GT", name: "Guatemala", bbox: [13.73, -92.25, 17.81, -88.22] },
  { iso2: "GW", name: "Guinea-Bissau", bbox: [10.97, -16.73, 12.68, -13.73] },
  { iso2: "GY", name: "Guyana", bbox: [1.27, -61.38, 8.56, -56.48] },
  { iso2: "HN", name: "Honduras", bbox: [12.98, -89.36, 15.98, -83.13] },
  { iso2: "HR", name: "Croatia", bbox: [42.42, 13.59, 46.5, 19.02] },
  { iso2: "HT", name: "Haiti", bbox: [18.04, -72.89, 19.94, -71.64] },
  { iso2: "HU", name: "Hungary", bbox: [45.74, 16.09, 48.53, 22.88] },
  { iso2: "ID", name: "Indonesia", bbox: [-10.34, 95.2, 5.55, 140.98] },
  { iso2: "IE", name: "Ireland", bbox: [51.59, -10.23, 55.16, -6] },
  { iso2: "IL", name: "Israel", bbox: [29.49, 34.25, 33.41, 35.82] },
  { iso2: "IN", name: "India", bbox: [8.08, 68.18, 35.5, 97.32] },
  { iso2: "IQ", name: "Iraq", bbox: [29.1, 38.77, 37.37, 48.53] },
  { iso2: "IR", name: "Iran", bbox: [25.2, 44.06, 39.69, 62.75] },
  { iso2: "IS", name: "Iceland", bbox: [63.4, -24.2, 66.47, -13.53] },
  { iso2: "IT", name: "Italy", bbox: [36.79, 7.02, 46.99, 18.01] },
  { iso2: "JM", name: "Jamaica", bbox: [17.72, -78.08, 18.52, -76.26] },
  { iso2: "JO", name: "Jordan", bbox: [29.19, 34.95, 33.37, 39.15] },
  { iso2: "JP", name: "Japan", bbox: [31.11, 129.85, 45.51, 145.77] },
  { iso2: "KE", name: "Kenya", bbox: [-4.68, 33.89, 4.98, 41.89] },
  { iso2: "KG", name: "Kyrgyzstan", bbox: [39.33, 69.29, 43.22, 80.21] },
  { iso2: "KH", name: "Cambodia", bbox: [10.42, 102.33, 14.7, 107.6] },
  { iso2: "KP", name: "North Korea", bbox: [37.83, 124.37, 42.53, 130.7] },
  { iso2: "KR", name: "South Korea", bbox: [34.44, 126.27, 38.62, 129.45] },
  { iso2: "KW", name: "Kuwait", bbox: [28.53, 46.53, 29.99, 48.43] },
  { iso2: "KZ", name: "Kazakhstan", bbox: [40.58, 46.48, 55.35, 87.32] },
  { iso2: "LA", name: "Laos", bbox: [14.32, 100.1, 22.4, 107.66] },
  { iso2: "LB", name: "Lebanon", bbox: [33.09, 35.11, 34.65, 36.6] },
  { iso2: "LK", name: "Sri Lanka", bbox: [5.92, 79.76, 9.5, 81.88] },
  { iso2: "LR", name: "Liberia", bbox: [4.35, -11.48, 8.49, -7.45] },
  { iso2: "LS", name: "Lesotho", bbox: [-30.65, 27.01, -28.6, 29.44] },
  { iso2: "LT", name: "Lithuania", bbox: [53.94, 21.05, 56.42, 26.59] },
  { iso2: "LU", name: "Luxembourg", bbox: [49.46, 5.79, 50.12, 6.35] },
  { iso2: "LV", name: "Latvia", bbox: [55.67, 21.05, 58.06, 28.15] },
  { iso2: "LY", name: "Libya", bbox: [19.5, 9.4, 33.18, 25.15] },
  { iso2: "MA", name: "Morocco", bbox: [21.42, -17.01, 35.92, -1.25] },
  { iso2: "MD", name: "Moldova", bbox: [45.46, 26.62, 48.45, 29.73] },
  { iso2: "ME", name: "Montenegro", bbox: [41.85, 18.44, 43.53, 20.35] },
  { iso2: "MG", name: "Madagascar", bbox: [-25.57, 43.22, -12.3, 50.5] },
  { iso2: "MK", name: "North Macedonia", bbox: [40.85, 20.48, 42.31, 22.92] },
  { iso2: "ML", name: "Mali", bbox: [10.16, -12.26, 25, 4.23] },
  { iso2: "MM", name: "Myanmar", bbox: [10.35, 92.27, 28.53, 101.16] },
  { iso2: "MN", name: "Mongolia", bbox: [41.6, 87.82, 52.11, 119.7] },
  { iso2: "MR", name: "Mauritania", bbox: [14.77, -17.06, 27.29, -4.82] },
  { iso2: "MW", name: "Malawi", bbox: [-16.48, 32.72, -9.41, 35.85] },
  { iso2: "MX", name: "Mexico", bbox: [14.55, -117.13, 32.53, -86.74] },
  { iso2: "MY", name: "Malaysia", bbox: [0.85, 100.13, 6.71, 119.16] },
  { iso2: "MZ", name: "Mozambique", bbox: [-26.85, 30.21, -10.47, 40.84] },
  { iso2: "NA", name: "Namibia", bbox: [-28.96, 11.77, -16.96, 25.26] },
  { iso2: "NC", name: "New Caledonia", bbox: [-22.29, 164.37, -20.3, 167.03] },
  { iso2: "NE", name: "Niger", bbox: [11.7, 0.15, 23.52, 15.95] },
  { iso2: "NG", name: "Nigeria", bbox: [4.28, 2.67, 13.87, 14.67] },
  { iso2: "NI", name: "Nicaragua", bbox: [10.72, -87.31, 15, -83.13] },
  { iso2: "NL", name: "Netherlands", bbox: [50.75, 4.14, 53.41, 7.19] },
  { iso2: "NO", name: "Norway", bbox: [58.03, 4.96, 80.33, 31.06] },
  { iso2: "NP", name: "Nepal", bbox: [26.35, 80.04, 30.41, 88.12] },
  { iso2: "NZ", name: "New Zealand", bbox: [-46.68, 166.49, -35.01, 178.29] },
  { iso2: "OM", name: "Oman", bbox: [16.64, 51.98, 24.98, 59.79] },
  { iso2: "PA", name: "Panama", bbox: [7.21, -82.9, 9.63, -77.2] },
  { iso2: "PE", name: "Peru", bbox: [-18.34, -81.25, -0.11, -68.68] },
  { iso2: "PG", name: "Papua New Guinea", bbox: [-10.35, 140.97, -2.6, 155.93] },
  { iso2: "PH", name: "Philippines", bbox: [5.8, 119.88, 18.54, 126.57] },
  { iso2: "PK", name: "Pakistan", bbox: [23.8, 60.84, 37.02, 77.05] },
  { iso2: "PL", name: "Poland", bbox: [49.07, 14.2, 54.82, 24.11] },
  { iso2: "PR", name: "Puerto Rico", bbox: [17.93, -67.21, 18.52, -65.63] },
  { iso2: "PS", name: "Palestine", bbox: [31.21, 34.2, 32.38, 35.56] },
  { iso2: "PT", name: "Portugal", bbox: [37.12, -9.49, 41.97, -6.21] },
  { iso2: "PY", name: "Paraguay", bbox: [-27.49, -62.65, -19.29, -54.25] },
  { iso2: "QA", name: "Qatar", bbox: [24.63, 50.75, 26.05, 51.62] },
  { iso2: "RO", name: "Romania", bbox: [43.65, 20.24, 48.26, 29.66] },
  { iso2: "RS", name: "Republic of Serbia", bbox: [42.25, 18.9, 46.11, 22.94] },
  { iso2: "RU", name: "Russia", bbox: [41.21, 19.6, 81.29, -169.7] },
  { iso2: "RW", name: "Rwanda", bbox: [-2.81, 28.86, -1.07, 30.83] },
  { iso2: "SA", name: "Saudi Arabia", bbox: [16.37, 34.63, 32.12, 55.64] },
  { iso2: "SD", name: "Sudan", bbox: [8.69, 22.07, 22, 38.6] },
  { iso2: "SE", name: "Sweden", bbox: [55.4, 11.22, 69.04, 24.16] },
  { iso2: "SI", name: "Slovenia", bbox: [45.49, 13.59, 46.86, 16.52] },
  { iso2: "SK", name: "Slovakia", bbox: [47.75, 16.95, 49.51, 22.54] },
  { iso2: "SL", name: "Sierra Leone", bbox: [6.92, -13.3, 10, -10.28] },
  { iso2: "SN", name: "Senegal", bbox: [12.31, -17.18, 16.64, -11.39] },
  { iso2: "SO", name: "Somalia", bbox: [-1.7, 40.97, 11.99, 51.14] },
  { iso2: "SR", name: "Suriname", bbox: [1.94, -58.07, 6.01, -53.99] },
  { iso2: "SS", name: "South Sudan", bbox: [3.49, 24.17, 11.71, 35.92] },
  { iso2: "SV", name: "El Salvador", bbox: [13.25, -90.1, 14.42, -87.82] },
  { iso2: "SY", name: "Syria", bbox: [32.32, 35.76, 37.11, 42.36] },
  { iso2: "SZ", name: "eSwatini", bbox: [-27.32, 30.79, -25.91, 32.11] },
  { iso2: "TD", name: "Chad", bbox: [7.52, 13.45, 23.44, 23.98] },
  { iso2: "TG", name: "Togo", bbox: [6.1, -0.17, 11.13, 1.62] },
  { iso2: "TH", name: "Thailand", bbox: [5.64, 97.77, 20.32, 105.65] },
  { iso2: "TJ", name: "Tajikistan", bbox: [36.7, 67.76, 40.88, 75.16] },
  { iso2: "TL", name: "East Timor", bbox: [-9.49, 124.92, -8.31, 127.01] },
  { iso2: "TM", name: "Turkmenistan", bbox: [35.22, 52.44, 42.78, 66.55] },
  { iso2: "TN", name: "Tunisia", bbox: [30.23, 7.48, 37.34, 11.51] },
  { iso2: "TR", name: "Turkey", bbox: [35.92, 26.04, 42.09, 44.81] },
  { iso2: "TW", name: "Taiwan", bbox: [22.52, 120.06, 25.05, 121.91] },
  { iso2: "TZ", name: "United Republic of Tanzania", bbox: [-11.72, 29.4, -1, 40.44] },
  { iso2: "UA", name: "Ukraine", bbox: [44.38, 22.13, 52.35, 40.14] },
  { iso2: "UG", name: "Uganda", bbox: [-1.39, 29.58, 4.22, 34.98] },
  { iso2: "US", name: "United States of America", bbox: [19.03, -168.08, 71.31, -66.98] },
  { iso2: "UY", name: "Uruguay", bbox: [-34.97, -58.39, -30.1, -53.13] },
  { iso2: "UZ", name: "Uzbekistan", bbox: [37.19, 55.98, 45.56, 72.62] },
  { iso2: "VE", name: "Venezuela", bbox: [0.76, -73.01, 11.85, -59.82] },
  { iso2: "VN", name: "Vietnam", bbox: [8.82, 102.12, 23.32, 109.47] },
  { iso2: "XK", name: "Kosovo", bbox: [41.87, 20.06, 43.17, 21.56] },
  { iso2: "YE", name: "Yemen", bbox: [12.62, 42.7, 19, 53.09] },
  { iso2: "ZA", name: "South Africa", bbox: [-34.81, 16.49, -22.19, 32.89] },
  { iso2: "ZM", name: "Zambia", bbox: [-17.94, 21.98, -8.19, 33.67] },
  { iso2: "ZW", name: "Zimbabwe", bbox: [-22.4, 25.26, -15.64, 33.03] },
];

const COUNTRIES: Country[] = RAW.map((entry) => ({
  iso2: entry.iso2,
  name: entry.name,
  bbox: {
    swLat: entry.bbox[0],
    swLon: entry.bbox[1],
    neLat: entry.bbox[2],
    neLon: entry.bbox[3],
  },
})).sort((a, b) => a.name.localeCompare(b.name));

const BY_ISO2 = new Map(COUNTRIES.map((country) => [country.iso2, country]));

export function listCountries(): Country[] {
  return COUNTRIES;
}

/** Resolve a country by ISO2 code or (case-insensitive) name. */
export function resolveCountry(codeOrName: string): Country | null {
  const query = codeOrName.trim();
  if (!query) return null;
  const upper = query.toUpperCase();
  if (/^[A-Z]{2}$/.test(upper)) {
    return BY_ISO2.get(upper) ?? null;
  }
  const lower = query.toLowerCase();
  return (
    COUNTRIES.find((c) => c.name.toLowerCase() === lower) ??
    COUNTRIES.find((c) => c.name.toLowerCase().includes(lower)) ??
    null
  );
}

/**
 * Parse a "swLat,swLon,neLat,neLon" bbox query parameter and validate it.
 * Returns null when the input is malformed or outside the lat/lon domain.
 */
export function parseBboxParam(raw: string): CountryBBox | null {
  const parts = raw.split(",").map((part) => Number(part.trim()));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return null;
  const [swLat, swLon, neLat, neLon] = parts;
  if (
    Math.abs(swLat) > 90 || Math.abs(neLat) > 90 ||
    Math.abs(swLon) > 180 || Math.abs(neLon) > 180
  ) {
    return null;
  }
  if (swLat > neLat || swLon > neLon) return null;
  return { swLat, swLon, neLat, neLon };
}
