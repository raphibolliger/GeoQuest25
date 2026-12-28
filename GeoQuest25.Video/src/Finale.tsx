import type { ReactNode } from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { fadeInAndOut } from "./fade";
import type { Journey, Sport } from "./journey";
import { MunicipalityHistory } from "./MunicipalityHistory";
import type { Scene } from "./scene";
import { musicCredit } from "./Soundtrack";
import { sportLabels } from "./sports";
import { colors, formatNumber, readableOnMap } from "./theme";
import type { Timeline } from "./timeline";
import { chapters, sportsByActivities, takeSnapshot } from "./timeline";

const equatorKilometers = 40_075;
const countingSeconds = 1.6;

export const AroundTheWorld = ({
  scene: { timeline },
}: {
  readonly scene: Scene;
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { activityCount, kilometers } = takeSnapshot(timeline, chapters.end);
  const countedKilometers = interpolate(
    frame,
    [0, countingSeconds * fps],
    [0, kilometers],
    { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) },
  );

  return (
    <Overlay
      opacity={fadeInAndOut(frame / fps, 0, durationInFrames / fps, 0.4)}
    >
      <div style={{ fontSize: 96, fontWeight: 500, color: colors.mutedText }}>
        Alle {formatNumber(activityCount)} Aktivitäten seit{" "}
        {timeline.activities[0].date.slice(0, 4)}
      </div>
      <div
        style={{
          fontSize: 460,
          fontWeight: 800,
          lineHeight: 1.05,
          letterSpacing: -16,
          color: colors.gold,
        }}
      >
        {formatNumber(countedKilometers)} km
      </div>
      {kilometers > equatorKilometers && (
        <div
          style={{
            fontSize: 160,
            fontWeight: 800,
            opacity: interpolate(
              frame,
              [(countingSeconds - 0.4) * fps, countingSeconds * fps],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            ),
          }}
        >
          Mehr als einmal um die Welt
        </div>
      )}
      <SportRow timeline={timeline} iconSize={150} />
    </Overlay>
  );
};

export const Summary = ({ scene }: { readonly scene: Scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { journey, timeline } = scene;
  const result = takeSnapshot(timeline, chapters.end);
  const days = new Set(timeline.activities.map((activity) => activity.date))
    .size;

  return (
    <Overlay
      darkness={0.84}
      paddingBottom={90}
      opacity={interpolate(frame, [0, 0.4 * fps], [0, 1], {
        extrapolateRight: "clamp",
      })}
    >
      <div style={{ fontSize: 190, fontWeight: 800, letterSpacing: -6 }}>
        Die ganze Schweiz gesehen
      </div>
      <div style={{ fontSize: 92, fontWeight: 800, color: colors.gold }}>
        {formatNumber(result.visitedCount)} Gemeinden, inklusive Liechtenstein
      </div>
      <div
        style={{
          fontSize: 54,
          fontWeight: 500,
          marginTop: 10,
          color: colors.mutedText,
        }}
      >
        {describeAreas(journey)}
      </div>

      <MunicipalityHistory timeline={timeline} />

      <div style={{ display: "flex", gap: 150, marginTop: 84 }}>
        <Figure value={result.activityCount} unit="Aktivitäten" />
        <Figure value={days} unit="Tage" />
        <Figure value={result.kilometers} unit="Kilometer" />
        <Figure value={result.climbMeters} unit="Höhenmeter" />
        <Figure value={result.movingHours} unit="Stunden" />
      </div>

      <SportRow timeline={timeline} iconSize={92} />

      <div
        style={{
          position: "absolute",
          bottom: 44,
          fontSize: 44,
          fontWeight: 500,
          color: colors.mutedText,
        }}
      >
        Gemeindegrenzen und Relief: © swisstopo · {musicCredit}
      </div>
    </Overlay>
  );
};

const SportRow = ({
  timeline,
  iconSize,
}: {
  readonly timeline: Timeline;
  readonly iconSize: number;
}) => {
  const { activitiesBySport } = takeSnapshot(timeline, chapters.end);
  return (
    <div
      style={{
        display: "flex",
        gap: iconSize * 0.6,
        marginTop: iconSize * 0.6,
        fontSize: Math.max(50, iconSize * 0.4),
        lineHeight: 1.2,
      }}
    >
      {sportsByActivities(timeline).map((sport) => (
        <SportIcon
          key={sport}
          sport={sport}
          count={activitiesBySport.get(sport)!}
          size={iconSize}
        />
      ))}
    </div>
  );
};

const SportIcon = ({
  sport,
  count,
  size,
}: {
  readonly sport: Sport;
  readonly count: number;
  readonly size: number;
}) => {
  const { name, Icon } = sportLabels[sport];
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        fontWeight: 500,
      }}
    >
      <Icon size={size} color={colors.gold} />
      {name}
      <span style={{ fontWeight: 800 }}>{formatNumber(count)}</span>
    </div>
  );
};

const describeAreas = ({ areas }: Journey): string => {
  const municipalities = areas.filter((area) => area.isMunicipality);
  const countIn = (country: string) =>
    municipalities.filter((area) => area.country === country).length;
  const enclaves = municipalities
    .filter((area) => area.country === "DE" || area.country === "IT")
    .map((area) => area.name.replace(" am Hochrhein", ""));
  const specialAreas = areas.length - municipalities.length;
  return [
    `${formatNumber(countIn("CH"))} in der Schweiz`,
    `${countIn("LI")} in Liechtenstein`,
    ...enclaves,
    `${specialAreas} Spezialflächen`,
  ].join(" · ");
};

const Figure = ({
  value,
  unit,
}: {
  readonly value: number;
  readonly unit: string;
}) => (
  <div>
    <div style={{ fontSize: 110, fontWeight: 800, lineHeight: 1 }}>
      {formatNumber(value)}
    </div>
    <div style={{ fontSize: 58, fontWeight: 500, color: colors.mutedText }}>
      {unit}
    </div>
  </div>
);

const Overlay = ({
  opacity,
  darkness = 0.66,
  paddingBottom = 0,
  children,
}: {
  readonly opacity: number;
  readonly darkness?: number;
  readonly paddingBottom?: number;
  readonly children: ReactNode;
}) => (
  <AbsoluteFill
    style={{
      justifyContent: "center",
      paddingBottom,
      alignItems: "center",
      textAlign: "center",
      color: colors.text,
      textShadow: readableOnMap,
      backgroundColor: `rgba(7, 11, 20, ${darkness})`,
      opacity,
    }}
  >
    {children}
  </AbsoluteFill>
);
