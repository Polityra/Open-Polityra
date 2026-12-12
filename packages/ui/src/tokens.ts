/**
 * Polityra Atlas design tokens.
 * Single source of truth for the light research interface.
 */
export const colors = {
  primary: {
    50: "#E7F0EC", 100: "#D5E7E0", 200: "#B8CEC7", 300: "#8FB5A9",
    400: "#55958B", 500: "#176B67", 600: "#125A56", 700: "#104B48",
    800: "#123D3D", 900: "#172B32",
  },
  accent: {
    50: "#FBF6EC", 100: "#F8F0E2", 200: "#EEDDBB", 300: "#E5C98F",
    400: "#D6A85F", 500: "#C58F42", 600: "#A9782F", 700: "#805A25",
    800: "#654820", 900: "#4A351B",
  },
  slate: {
    50: "#F8F9F6", 100: "#F1F4F0", 200: "#E1E8E4", 300: "#CAD6D0",
    400: "#A2B2AA", 500: "#82918A", 600: "#647471", 700: "#435A58",
    800: "#2A4145", 900: "#172B32", 950: "#122328",
  },
  neutral: {
    50: "#F8F9F6", 100: "#F1F4F0", 200: "#E1E8E4", 300: "#CAD6D0",
    400: "#A2B2AA", 500: "#82918A", 600: "#647471", 700: "#435A58",
    800: "#2A4145", 900: "#172B32", 950: "#122328",
  },
  success: { DEFAULT: "#34866B", light: "#E7F0EC", dark: "#176B67" },
  warning: { DEFAULT: "#A9782F", light: "#F8F0E2", dark: "#805A25" },
  error: { DEFAULT: "#B95353", light: "#F8EAEA", dark: "#9B4141" },
  info: { DEFAULT: "#176B67", light: "#E7F0EC", dark: "#125A56" },
} as const;

export const gradients = {
  brand: "linear-gradient(135deg, #176B67 0%, #2D8179 100%)",
  accent: "linear-gradient(135deg, #176B67 0%, #D6A85F 100%)",
  hero: "radial-gradient(ellipse at 50% 70%, rgba(23,107,103,.18), transparent 62%), radial-gradient(ellipse at 85% 90%, rgba(214,168,95,.12), transparent 52%)",
} as const;

export const spacing = {
  xs: "0.25rem", sm: "0.5rem", md: "1rem", lg: "1.5rem",
  xl: "2rem", "2xl": "2.5rem", "3xl": "3rem",
} as const;

export const radii = {
  sm: "0.25rem", md: "0.5rem", lg: "0.75rem",
  xl: "1rem", "2xl": "1.25rem", full: "9999px",
} as const;

export const typography = {
  fontFamily: {
    display: ["Outfit", "Inter", "system-ui", "sans-serif"],
    sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
    mono: ["JetBrains Mono", "Fira Code", "monospace"],
  },
  fontSize: {
    xs: ["0.75rem", { lineHeight: "1rem" }],
    sm: ["0.875rem", { lineHeight: "1.25rem" }],
    base: ["1rem", { lineHeight: "1.5rem" }],
    lg: ["1.125rem", { lineHeight: "1.75rem" }],
    xl: ["1.25rem", { lineHeight: "1.75rem" }],
    "2xl": ["1.5rem", { lineHeight: "2rem" }],
    "3xl": ["1.875rem", { lineHeight: "2.25rem" }],
    "4xl": ["3rem", { lineHeight: "1.1" }],
  },
  fontWeight: { light: 300, regular: 400, medium: 500, semibold: 600 },
} as const;

export const zIndex = {
  below: -1, default: 0, dropdown: 1000, sticky: 1100,
  banner: 1200, overlay: 1300, modal: 1400, popover: 1500, toast: 1600,
} as const;
