import { fitText } from "@remotion/layout-utils";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { fadeInAndOut } from "./fade";
import type { Sport } from "./journey";
import { regionCodes } from "./regions";
import type { Scene } from "./scene";
import { sportLabels } from "./sports";
import {
  colors,
  fontFamily,
  formatDate,
  formatNumber,
  readableOnMap,
} from "./theme";
import type { RegionProgress, Snapshot, Timeline } from "./timeline";
import {
  chapters,
  completionOf,
  countUntil,
  sportsByActivities,
  takeSnapshot,
} from "./timeline";

const readableStepSeconds = 0.15;
const milestoneSeconds = 1;
const areaName = { width: 860, fontSize: 84 };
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
    chapters.journeyStart,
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
            chapters.firstMunicipalityStart - 0.4,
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
        <CurrentVisit scene={scene} snapshot={calmSnapshot} />
        <Totals snapshot={snapshot} />
        <SportList
          activitiesBySport={snapshot.activitiesBySport}
          currentSport={
            snapshot.tour === undefined
              ? undefined
              : timeline.tours[snapshot.tour].sport
          }
          sports={sportsByActivities(timeline)}
        />
        <RegionRow timeline={timeline} second={second} />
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

const CurrentVisit = ({
  scene: { journey, timeline },
  snapshot: { date, visitedCount },
}: {
  readonly scene: Scene;
  readonly snapshot: Snapshot;
}) => {
  if (date === undefined || visitedCount === 0) {
    return null;
  }
  const latestArea = journey.areas[timeline.visits[visitedCount - 1].area].name;
  const { fontSize } = fitText({
    text: latestArea,
    withinWidth: areaName.width,
    fontFamily,
    fontWeight: 800,
  });

  return (
    <div style={{ position: "absolute", left: 120, top: 730 }}>
      <div style={{ fontWeight: 800, fontSize: 130, lineHeight: 1.1 }}>
        {date.slice(0, 4)}
      </div>
      <div style={{ fontWeight: 500, fontSize: 70, color: colors.mutedText }}>
        {formatDate(date).replace(/ \d{4}$/, "")}
      </div>
      <div
        style={{
          fontWeight: 800,
          fontSize: Math.min(areaName.fontSize, fontSize),
          lineHeight: `${areaName.fontSize * 1.2}px`,
          marginTop: 24,
          color: colors.gold,
          whiteSpace: "nowrap",
        }}
      >
        {latestArea}
      </div>
    </div>
  );
};

const Totals = ({ snapshot }: { readonly snapshot: Snapshot }) => (
  <div
    style={{
      position: "absolute",
      right: 120,
      top: 96,
      display: "grid",
      gridTemplateColumns: "300px 350px",
      columnGap: 40,
      rowGap: 26,
      textAlign: "right",
    }}
  >
    <Total value={snapshot.kilometers} unit="Kilometer" />
    <Total value={snapshot.climbMeters} unit="Höhenmeter" />
    <Total value={snapshot.activityCount} unit="Aktivitäten" />
    <Total value={snapshot.movingHours} unit="Stunden" />
  </div>
);

const Total = ({
  value,
  unit,
}: {
  readonly value: number;
  readonly unit: string;
}) => (
  <div>
    <div style={{ fontWeight: 800, fontSize: 80, lineHeight: 1 }}>
      {formatNumber(value)}
    </div>
    <div style={{ fontWeight: 500, fontSize: 52, color: colors.mutedText }}>
      {unit}
    </div>
  </div>
);

const SportList = ({
  sports,
  activitiesBySport,
  currentSport,
}: {
  readonly sports: readonly Sport[];
  readonly activitiesBySport: ReadonlyMap<Sport, number>;
  readonly currentSport: Sport | undefined;
}) => (
  <div
    style={{
      position: "absolute",
      right: 120,
      bottom: 196,
      display: "grid",
      gridTemplateColumns: "420px 400px",
      columnGap: 48,
      rowGap: 14,
      whiteSpace: "nowrap",
    }}
  >
    {sports.map((sport) => {
      const { name, Icon } = sportLabels[sport];
      const activities = activitiesBySport.get(sport) ?? 0;
      return (
        <div
          key={sport}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontSize: 47,
            fontWeight: 500,
            color: sport === currentSport ? colors.gold : colors.text,
            opacity: activities === 0 ? 0.35 : 1,
          }}
        >
          <Icon size={54} style={{ flexShrink: 0 }} />
          {name}
          <span style={{ marginLeft: "auto", fontWeight: 800 }}>
            {activities}
          </span>
        </div>
      );
    })}
  </div>
);

export const RegionRow = ({
  timeline,
  second,
}: {
  readonly timeline: Pick<Timeline, "regions">;
  readonly second: number;
}) => (
  <div
    style={{
      position: "absolute",
      left: 120,
      right: 120,
      bottom: 62,
      display: "grid",
      gridAutoFlow: "column",
      gridAutoColumns: "1fr",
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
