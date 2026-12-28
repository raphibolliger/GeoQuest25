import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { fadeInAndOut } from "./fade";
import type { Scene } from "./scene";
import { colors, formatDate, readableOnMap } from "./theme";

export const LastMunicipality = ({
  scene: { journey, timeline },
}: {
  readonly scene: Scene;
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const lastVisit = timeline.visits.at(-1)!;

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
      <div style={{ fontSize: 96, fontWeight: 500 }}>Die letzte Gemeinde</div>
      <div
        style={{
          fontSize: 300,
          fontWeight: 800,
          lineHeight: 1.05,
          color: colors.gold,
        }}
      >
        {journey.areas[lastVisit.area].name}
      </div>
      <div style={{ fontSize: 96, fontWeight: 500 }}>
        {formatDate(timeline.tours[lastVisit.tour].date)}
      </div>
    </AbsoluteFill>
  );
};
