import { loadFont } from "@remotion/google-fonts/Inter";

export const { fontFamily, waitUntilDone: waitForFont } = loadFont("normal", {
  weights: ["500", "800"],
  subsets: ["latin", "latin-ext"],
});

export const colors = {
  background: "#070b14",
  text: "#ffffff",
  mutedText: "#bccbe8",
  gold: "#ffd640",
  visited: "#2563eb",
};

export const readableOnMap = "0 0 50px #070b14, 0 0 20px #070b14";

export const formatNumber = (value: number): string =>
  Math.round(value).toLocaleString("de-CH");

export const formatDate = (isoDate: string): string =>
  `${formatDayAndMonth(isoDate)} ${isoDate.slice(0, 4)}`;

export const formatDayAndMonth = (isoDate: string): string =>
  new Date(`${isoDate}T12:00:00`).toLocaleDateString("de-CH", {
    day: "numeric",
    month: "long",
  });
