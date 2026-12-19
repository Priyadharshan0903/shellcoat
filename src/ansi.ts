// ANSI slots 0–7 are the standard colors. Slots 8–15 are their bright variants.
const names = ["Black", "Red", "Green", "Yellow", "Blue", "Magenta", "Cyan", "White"];
export const ansiNames = [...names, ...names.map((name) => "Bright " + name.toLowerCase())];

export function defaultAnsi(name: string): string[] {
  switch (name) {
    case "Matcha":
      return [
        "#25342E", "#F39A95", "#96D8A5", "#EAC98D", "#95BFE0", "#D4A9D8", "#81D5C6", "#BAC8C1",
        "#90A89B", "#FFB4A8", "#BDFFD5", "#FFE3A8", "#B7DCFF", "#F2C1F4", "#A4F6E4", "#F3FFF8",
      ];
    case "Ember":
      return [
        "#362A32", "#FF9280", "#B7D79D", "#F5BC79", "#A8B7EF", "#E79ABA", "#8DD2D3", "#CBBDC7",
        "#AD99A9", "#FFB2A0", "#D6F6B1", "#FFE1A3", "#CBD2FF", "#FFC0DC", "#ADF3EE", "#FFF8F3",
      ];
    default:
      return [
        "#283143", "#FF9795", "#A6E3A1", "#F1C77D", "#8AB4FF", "#C3A6FF", "#7FDCED", "#BAC3D3",
        "#91A0B8", "#FFB9B4", "#C2F9C0", "#FFE1A3", "#B3CFFF", "#DEC6FF", "#9FF5FF", "#F5F8FF",
      ];
  }
}

// Choose the more legible ink for numbers on user-defined swatches.
export function swatchInk(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.179 ? "#000000" : "#FFFFFF";
}
