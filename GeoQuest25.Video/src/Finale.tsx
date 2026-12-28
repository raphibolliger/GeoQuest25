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
import type { Scene } from "./scene";
import { sportLabels } from "./sports";
import { colors, formatNumber, readableOnMap } from "./theme";
import { chapters, sportsByTours, takeSnapshot } from "./timeline";

const equatorKilometers = 40_075;

export const AroundTheWorld = ({
  journey: { total },
}: {
  readonly journey: Journey;
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const countedKilometers = interpolate(
    frame,
    [0, 1.6 * fps],
    [0, total.kilometers],
    { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) },
  );

  return (
    <Overlay
      opacity={fadeInAndOut(frame / fps, 0, durationInFrames / fps, 0.4)}
    >
      <div style={{ fontSize: 96, fontWeight: 500, color: colors.mutedText }}>
        Alle {formatNumber(total.activities)} Aktivitäten seit {total.firstYear}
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
      {total.kilometers > equatorKilometers && (
        <div style={{ fontSize: 160, fontWeight: 800 }}>
          Mehr als einmal um die Welt
        </div>
      )}
      <SportRow>
        {total.activitiesBySport.map(({ sport, activities }) => (
          <SportIcon key={sport} sport={sport} count={activities} />
        ))}
      </SportRow>
    </Overlay>
  );
};

export const Summary = ({ scene }: { readonly scene: Scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { journey, timeline } = scene;
  const result = takeSnapshot(timeline, chapters.end);
  const days = new Set(timeline.tours.map((tour) => tour.date)).size;

  return (
    <Overlay
      opacity={interpolate(frame, [0, 0.4 * fps], [0, 1], {
        extrapolateRight: "clamp",
      })}
    >
      <div style={{ fontSize: 240, fontWeight: 800, letterSpacing: -7 }}>
        Die ganze Schweiz gesehen
      </div>
      <div style={{ fontSize: 100, fontWeight: 800, color: colors.gold }}>
        {formatNumber(result.visitedCount)} Gemeinden, inklusive Liechtenstein
      </div>
      <div
        style={{
          fontSize: 58,
          fontWeight: 500,
          marginTop: 16,
          color: colors.mutedText,
        }}
      >
        {describeAreas(journey)}
      </div>

      <div style={{ display: "flex", gap: 130, marginTop: 100 }}>
        <Figure value={result.startedTours} unit="Touren" />
        <Figure value={days} unit="Tage" />
        <Figure value={result.meters / 1000} unit="Kilometer" />
        <Figure value={result.climbMeters} unit="Höhenmeter" />
        <Figure value={result.movingSeconds / 3600} unit="Stunden" />
      </div>

      <SportRow>
        {sportsByTours(timeline).map((sport) => (
          <SportIcon
            key={sport}
            sport={sport}
            count={result.toursBySport.get(sport)!}
          />
        ))}
      </SportRow>

      <div
        style={{
          position: "absolute",
          bottom: 70,
          fontSize: 48,
          fontWeight: 500,
          color: colors.mutedText,
        }}
      >
        Gemeindegrenzen und Relief: © swisstopo
      </div>
    </Overlay>
  );
};

const SportRow = ({ children }: { readonly children: ReactNode }) => (
  <div style={{ display: "flex", gap: 90, marginTop: 100 }}>{children}</div>
);

const SportIcon = ({
  sport,
  count,
}: {
  readonly sport: Sport;
  readonly count: number;
}) => {
  const { name, Icon } = sportLabels[sport];
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        fontSize: 60,
        fontWeight: 500,
      }}
    >
      <Icon size={150} color={colors.gold} />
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
    <div style={{ fontSize: 130, fontWeight: 800, lineHeight: 1 }}>
      {formatNumber(value)}
    </div>
    <div style={{ fontSize: 66, fontWeight: 500, color: colors.mutedText }}>
      {unit}
    </div>
  </div>
);

const Overlay = ({
  opacity,
  children,
}: {
  readonly opacity: number;
  readonly children: ReactNode;
}) => (
  <AbsoluteFill
    style={{
      justifyContent: "center",
      alignItems: "center",
      textAlign: "center",
      color: colors.text,
      textShadow: readableOnMap,
      backgroundColor: "rgba(7, 11, 20, 0.66)",
      opacity,
    }}
  >
    {children}
  </AbsoluteFill>
);
