import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { sportLabels } from "./sports";
import { colors } from "./theme";
import type { Timeline } from "./timeline";
import { sportsByActivities } from "./timeline";

export const Title = ({ timeline }: { readonly timeline: Timeline }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
        color: colors.text,
        backgroundColor: "rgba(7, 11, 20, 0.45)",
        opacity: interpolate(
          frame,
          [durationInFrames - 0.7 * fps, durationInFrames],
          [1, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
        ),
      }}
    >
      <Interactive.Div
        name="Projekt"
        style={{ fontSize: 110, fontWeight: 800, color: colors.gold }}
      >
        <div style={{ fontSize: 260, lineHeight: 1.1 }}>🇨🇭</div>
        GeoQuest
      </Interactive.Div>
      <Interactive.Div
        name="Titel"
        style={{
          fontSize: 236,
          fontWeight: 800,
          lineHeight: 1.1,
          letterSpacing: -7,
          scale: interpolate(frame, [0, 3 * fps], [0.96, 1], {
            extrapolateRight: "clamp",
            easing: Easing.out(Easing.cubic),
          }),
        }}
      >
        Sportlich in jeder
        <br />
        Gemeinde der Schweiz
      </Interactive.Div>
      <Interactive.Div
        name="Untertitel"
        style={{
          fontSize: 76,
          fontWeight: 500,
          marginTop: 36,
          color: colors.mutedText,
          opacity: interpolate(frame, [0.7 * fps, 1.2 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        (und Liechtenstein)
      </Interactive.Div>
      <Interactive.Div
        name="Sportarten"
        style={{
          position: "absolute",
          bottom: 170,
          display: "flex",
          gap: 110,
          color: colors.gold,
          opacity: interpolate(frame, [1 * fps, 1.6 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        {sportsByActivities(timeline).map((sport) => {
          const { Icon } = sportLabels[sport];
          return <Icon key={sport} size={150} />;
        })}
      </Interactive.Div>
    </AbsoluteFill>
  );
};
