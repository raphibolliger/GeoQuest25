import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { fadeInAndOut } from "./fade";
import { colors, formatDate, readableOnMap } from "./theme";
import type { Spotlight } from "./timeline";

export const MunicipalitySpotlight = ({
  spotlight: { headline, text, date },
}: {
  readonly spotlight: Spotlight;
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 170,
        textAlign: "center",
        color: colors.text,
        textShadow: readableOnMap,
        opacity: fadeInAndOut(frame / fps, 0, durationInFrames / fps, 0.4),
      }}
    >
      <div style={{ fontSize: 96, fontWeight: 500 }}>{headline}</div>
      <div
        style={{
          fontSize: 300,
          fontWeight: 800,
          lineHeight: 1.05,
          color: colors.gold,
        }}
      >
        {text}
      </div>
      <div style={{ fontSize: 96, fontWeight: 500 }}>{formatDate(date)}</div>
    </AbsoluteFill>
  );
};
