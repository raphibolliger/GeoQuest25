import type { ReactNode } from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { fadeInAndOut } from "./fade";
import type { Sport } from "./journey";
import { regionCodes } from "./regions";
import type { Scene } from "./scene";
import { sportLabels } from "./sports";
import { colors, formatDate, formatNumber, readableOnMap } from "./theme";
import type { RegionProgress, Timeline } from "./timeline";
import {
  chapters,
  completionOf,
  countUntil,
  sportsByTours,
  takeSnapshot,
} from "./timeline";

const readableStepSeconds = 0.15;
const milestoneSeconds = 1;
const detailsEnd = chapters.journeyEnd - 0.4;

export const Dashboard = ({ scene }: { readonly scene: Scene }) => {
  const second = useCurrentFrame() / useVideoConfig().fps;
  const { timeline, journey } = scene;
  const snapshot = takeSnapshot(timeline, second);
  const calmSnapshot = takeSnapshot(
    timeline,
    Math.floor(second / readableStepSeconds) * readableStepSeconds,
  );
  const detailsOpacity = fadeInAndOut(
    second,
    chapters.journeyStart - 0.4,
    detailsEnd,
  );

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        color: colors.text,
        textShadow: readableOnMap,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 120,
          top: 90,
          opacity: fadeInAndOut(
            second,
            chapters.journeyStart - 0.4,
            chapters.finaleStart + 0.6,
          ),
        }}
      >
        <Counter
          count={snapshot.visitedCount}
          total={journey.areas.length}
          timeline={timeline}
          second={second}
        />
      </div>

      <div style={{ opacity: detailsOpacity }}>
        <CurrentTour scene={scene} snapshot={calmSnapshot} />
        <Totals snapshot={snapshot} />
        <SportList
          toursBySport={snapshot.toursBySport}
          currentSport={
            snapshot.currentTour === undefined
              ? undefined
              : timeline.tours[snapshot.currentTour].sport
          }
          sports={sportsByTours(timeline)}
        />
        <RegionGrid timeline={timeline} second={second} />
        <Callouts timeline={timeline} second={second} />
      </div>

      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          height: 18,
          width: `${(snapshot.visitedCount / journey.areas.length) * 100}%`,
          backgroundColor: colors.gold,
          opacity: detailsOpacity,
        }}
      />
    </div>
  );
};

const Counter = ({
  count,
  total,
  timeline,
  second,
}: {
  readonly count: number;
  readonly total: number;
  readonly timeline: Timeline;
  readonly second: number;
}) => {
  const milestone = Math.floor(count / 500) * 500;
  const reachedAt =
    count === total
      ? timeline.visits[total - 1].second
      : milestone > 0
        ? timeline.visits[milestone - 1].second
        : -Infinity;
  const celebration = Math.max(0, 1 - (second - reachedAt) / milestoneSeconds);

  return (
    <>
      <div
        style={{
          fontWeight: 800,
          fontSize: 330,
          lineHeight: 1,
          letterSpacing: -14,
          transformOrigin: "left center",
          scale: `${1 + 0.12 * celebration ** 2}`,
          color: celebration > 0 || count === total ? colors.gold : colors.text,
        }}
      >
        {formatNumber(count)}
      </div>
      <div style={{ fontWeight: 500, fontSize: 84, color: colors.mutedText }}>
        von {formatNumber(total)} Gemeinden
      </div>
      <div style={{ fontWeight: 500, fontSize: 64, color: colors.mutedText }}>
        inklusive Liechtenstein
      </div>
    </>
  );
};

const CurrentTour = ({
  scene: { journey, timeline },
  snapshot: { currentTour, visitedCount },
}: {
  readonly scene: Scene;
  readonly snapshot: ReturnType<typeof takeSnapshot>;
}) => {
  if (currentTour === undefined || visitedCount === 0) {
    return null;
  }
  const { date } = timeline.tours[currentTour];
  const latestArea = journey.areas[timeline.visits[visitedCount - 1].area].name;

  return (
    <div style={{ position: "absolute", left: 120, top: 730, width: 860 }}>
      <div style={{ fontWeight: 800, fontSize: 130, lineHeight: 1.1 }}>
        {date.slice(0, 4)}
      </div>
      <div style={{ fontWeight: 500, fontSize: 70, color: colors.mutedText }}>
        {formatDate(date).replace(/ \d{4}$/, "")}
      </div>
      <div
        style={{
          fontWeight: 800,
          fontSize: 84,
          marginTop: 24,
          color: colors.gold,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {latestArea}
      </div>
    </div>
  );
};

const Totals = ({
  snapshot,
}: {
  readonly snapshot: ReturnType<typeof takeSnapshot>;
}) => (
  <div
    style={{
      position: "absolute",
      left: 120,
      bottom: 66,
      display: "grid",
      gridTemplateColumns: "470px 470px",
      rowGap: 22,
    }}
  >
    <Total value={formatNumber(snapshot.meters / 1000)} unit="Kilometer" />
    <Total value={formatNumber(snapshot.climbMeters)} unit="Höhenmeter" />
    <Total value={formatNumber(snapshot.startedTours)} unit="Touren" />
    <Total value={formatNumber(snapshot.movingSeconds / 3600)} unit="Stunden" />
  </div>
);

const Total = ({
  value,
  unit,
}: {
  readonly value: string;
  readonly unit: ReactNode;
}) => (
  <div>
    <div style={{ fontWeight: 800, fontSize: 86, lineHeight: 1 }}>{value}</div>
    <div style={{ fontWeight: 500, fontSize: 52, color: colors.mutedText }}>
      {unit}
    </div>
  </div>
);

const SportList = ({
  sports,
  toursBySport,
  currentSport,
}: {
  readonly sports: readonly Sport[];
  readonly toursBySport: ReadonlyMap<Sport, number>;
  readonly currentSport: Sport | undefined;
}) => (
  <div
    style={{
      position: "absolute",
      right: 100,
      bottom: 80,
      display: "grid",
      gridTemplateColumns: "440px 380px",
      columnGap: 50,
      rowGap: 14,
    }}
  >
    {sports.map((sport) => {
      const { name, Icon } = sportLabels[sport];
      const tours = toursBySport.get(sport) ?? 0;
      return (
        <div
          key={sport}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            fontSize: 52,
            fontWeight: 500,
            color: sport === currentSport ? colors.gold : colors.text,
            opacity: tours === 0 ? 0.35 : 1,
          }}
        >
          <Icon size={58} />
          {name}
          <span style={{ marginLeft: "auto", fontWeight: 800 }}>{tours}</span>
        </div>
      );
    })}
  </div>
);

const RegionGrid = ({
  timeline,
  second,
}: {
  readonly timeline: Timeline;
  readonly second: number;
}) => (
  <div
    style={{
      position: "absolute",
      right: 100,
      top: 100,
      display: "grid",
      gridTemplateColumns: "repeat(4, 122px)",
      gap: 14,
    }}
  >
    {regionCodes.map((code) => (
      <RegionTile
        key={code}
        code={code}
        progress={timeline.regions.get(code)!}
        second={second}
      />
    ))}
  </div>
);

const RegionTile = ({
  code,
  progress,
  second,
}: {
  readonly code: string;
  readonly progress: RegionProgress;
  readonly second: number;
}) => {
  const share = countUntil(progress.visitSeconds, second) / progress.total;
  const completed = completionOf(progress) ?? Infinity;
  const isComplete = second >= completed;

  return (
    <div
      style={{
        position: "relative",
        height: 84,
        borderRadius: 14,
        overflow: "hidden",
        backgroundColor: "rgba(130, 155, 205, 0.2)",
        scale: `${interpolate(second, [completed, completed + 0.12, completed + 0.7], [1, 1.3, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}`,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: `${share * 100}%`,
          backgroundColor: isComplete ? colors.gold : colors.visited,
        }}
      />
      <div
        style={{
          position: "relative",
          textAlign: "center",
          lineHeight: "84px",
          fontSize: 52,
          fontWeight: 800,
          textShadow: isComplete ? "none" : undefined,
          color: isComplete ? colors.background : colors.text,
        }}
      >
        {code}
      </div>
    </div>
  );
};

const Callouts = ({
  timeline,
  second,
}: {
  readonly timeline: Timeline;
  readonly second: number;
}) => {
  const callout = timeline.callouts.find(
    ({ start, end }) => second >= start && second < end,
  );
  if (!callout) {
    return null;
  }
  return (
    <div
      style={{
        position: "absolute",
        left: 120,
        top: 1130,
        padding: "20px 34px 26px",
        borderRadius: 24,
        textShadow: "none",
        backgroundColor: colors.gold,
        color: colors.background,
        opacity: fadeInAndOut(second, callout.start, callout.end, 0.18),
        translate: `${interpolate(second, [callout.start, callout.start + 0.25], [-60, 0], { extrapolateRight: "clamp" })}px 0`,
      }}
    >
      <div style={{ fontSize: 50, fontWeight: 500 }}>{callout.title}</div>
      <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.1 }}>
        {callout.text}
      </div>
    </div>
  );
};
