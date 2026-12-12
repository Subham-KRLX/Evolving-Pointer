export const PALETTES = [
  {
    name: "day",
    label: "Day",
    fireBlend: "source-over",
    fireStrength: 0.5,
    colors: {
      paper: "#ece4d2",
      paperRGB: "236, 228, 210",
      ink: "#16130f",
      inkRGB: "22, 19, 15",
      text: "#16130f",
      accent: "#b8321f",
      accentRGB: "184, 50, 31",
      blotch: "rgba(160, 128, 88, 0.07)",
      fibreLight: "rgba(255, 255, 255, 0.22)",
      fibreDark: "rgba(90, 70, 50, 0.07)",
      edge: "rgba(70, 50, 30, 0.24)",
      fire: ["#f2734a", "#d23f24", "#a32a18"],
    },
  },
  {
    name: "night",
    label: "Night",
    fireBlend: "lighter",
    fireStrength: 0.85,
    colors: {
      paper: "#11100e",
      paperRGB: "17, 16, 14",
      ink: "#d6b25e",
      inkRGB: "214, 178, 94",
      text: "#e9dcc0",
      accent: "#e0533a",
      accentRGB: "224, 83, 58",
      blotch: "rgba(120, 90, 40, 0.06)",
      fibreLight: "rgba(214, 178, 94, 0.06)",
      fibreDark: "rgba(0, 0, 0, 0.35)",
      edge: "rgba(0, 0, 0, 0.55)",
      fire: ["#fff1c9", "#ff9a3d", "#c2331b"],
    },
  },
];

/** The palette with this name, or the first one when the name is unknown. */
export function paletteNamed(name) {
  return PALETTES.find((palette) => palette.name === name) ?? PALETTES[0];
}

/** The palette after `palette`, wrapping round to the first. */
export function nextPalette(palette) {
  return PALETTES[(PALETTES.indexOf(palette) + 1) % PALETTES.length];
}
