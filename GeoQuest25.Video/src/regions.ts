import type { Area } from "./journey";

export const liechtensteinCode = "FL";

export const regionNames: Readonly<Record<string, string>> = {
  ZH: "Zürich",
  BE: "Bern",
  LU: "Luzern",
  UR: "Uri",
  SZ: "Schwyz",
  OW: "Obwalden",
  NW: "Nidwalden",
  GL: "Glarus",
  ZG: "Zug",
  FR: "Freiburg",
  SO: "Solothurn",
  BS: "Basel-Stadt",
  BL: "Basel-Landschaft",
  SH: "Schaffhausen",
  AR: "Appenzell Ausserrhoden",
  AI: "Appenzell Innerrhoden",
  SG: "St. Gallen",
  GR: "Graubünden",
  AG: "Aargau",
  TG: "Thurgau",
  TI: "Tessin",
  VD: "Waadt",
  VS: "Wallis",
  NE: "Neuenburg",
  GE: "Genf",
  JU: "Jura",
  [liechtensteinCode]: "Liechtenstein",
};

export const regionCodes = Object.keys(regionNames);

export const regionOf = (area: Area): string | undefined => {
  if (area.country === "LI") {
    return liechtensteinCode;
  }
  return area.canton === null ? undefined : regionCodes[area.canton - 1];
};
