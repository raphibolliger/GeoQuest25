import { measureText } from "@remotion/layout-utils";
import type { Camera } from "../camera";
import { RegionRow } from "../Dashboard";
import { sportLabels } from "../sports";
import {
  colors,
  fontFamily,
  formatDate,
  formatNumber,
  readableOnMap,
} from "../theme";
import { countUntil } from "../timeline";
import { OverviewMap } from "./OverviewMap";
import type { LongScene } from "./long-scene";
import type { Day, TimedTour, TimedTourVisit } from "./long-timeline";

const panel = { left: 120, width: 1110 };
const shortestShownMeters = 50;
const widestName = 470;
const list = { top: 830, height: 1110, columnGap: 36 };

const listLayouts = [
  { columns: 1, fontSize: 54, rowHeight: 70 },
  { columns: 2, fontSize: 48, rowHeight: 63 },
  { columns: 3, fontSize: 42, rowHeight: 54 },
];

export const DayPanel = ({
  scene,
  day,
  camera,
  second,
}: {
  readonly scene: LongScene;
  readonly day: Day;
  readonly camera: Camera;
  readonly second: number;
}) => {
  const { timeline, journey } = scene;
  const visitedCount = countUntil(
    timeline.firstVisits.map((visit) => visit.second),
    second,
  );
  const currentTour = day.tours.find((tour) => second < tour.end);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        color: colors.text,
        textShadow: readableOnMap,
        background:
          "linear-gradient(to right, rgba(7, 11, 20, 0.93) 1180px, rgba(7, 11, 20, 0) 1400px), linear-gradient(to top, rgba(7, 11, 20, 0.85) 60px, rgba(7, 11, 20, 0) 220px)",
      }}
    >
      <div style={{ position: "absolute", left: panel.left, top: 84 }}>
        <div
          style={{
            fontSize: 200,
            fontWeight: 800,
            lineHeight: 1,
            letterSpacing: -9,
          }}
        >
          {formatNumber(visitedCount)}
        </div>
        <div style={{ fontSize: 54, fontWeight: 500, color: colors.mutedText }}>
          von {formatNumber(journey.areas.length)} Gemeinden
        </div>
      </div>
      <div style={{ position: "absolute", left: 745, top: 84 }}>
        <OverviewMap scene={scene} day={day} camera={camera} />
      </div>

      <div style={{ position: "absolute", left: panel.left, top: 440 }}>
        <div style={{ fontSize: 46, fontWeight: 500, color: colors.mutedText }}>
          Tag {day.number} von {timeline.dayCount}
        </div>
        <div style={{ fontSize: 104, fontWeight: 800, lineHeight: 1.15 }}>
          {formatDate(day.date)}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 6,
            marginTop: 12,
          }}
        >
          {day.tours.map((tour) => (
            <TourLine
              key={tour.start}
              tour={tour}
              isCurrent={tour === currentTour}
            />
          ))}
        </div>
      </div>

      <Municipalities scene={scene} day={day} second={second} />
      <RegionRow timeline={timeline} second={second} />
      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          height: 18,
          width: `${(visitedCount / journey.areas.length) * 100}%`,
          backgroundColor: colors.gold,
        }}
      />
    </div>
  );
};

const TourLine = ({
  tour: { sport, meters },
  isCurrent,
}: {
  readonly tour: TimedTour;
  readonly isCurrent: boolean;
}) => {
  const { name, Icon } = sportLabels[sport];
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 20,
        fontSize: 58,
        fontWeight: 500,
        lineHeight: 1.2,
        color: isCurrent ? colors.gold : colors.text,
      }}
    >
      <Icon size={66} />
      {name}
      {meters >= shortestShownMeters && `, ${describeKilometers(meters)}`}
    </div>
  );
};

const describeKilometers = (meters: number): string =>
  `${(meters / 1000).toFixed(meters < 10_000 ? 1 : 0)} km`;

const Municipalities = ({
  scene: { journey },
  day: { municipalities },
  second,
}: {
  readonly scene: LongScene;
  readonly day: Day;
  readonly second: number;
}) => {
  const { fontSize, rowHeight } =
    listLayouts.find(
      (layout) =>
        municipalities.length <=
        layout.columns * Math.floor(list.height / layout.rowHeight),
    ) ?? listLayouts.at(-1)!;
  const rows = Math.floor(list.height / rowHeight);
  const names = municipalities.map((visit) => {
    const { name } = journey.areas[visit.area];
    const { width } = measureText({
      text: name,
      fontFamily,
      fontWeight: weightOf(visit),
      fontSize,
    });
    return { visit, name, width, shrink: Math.min(1, widestName / width) };
  });
  const columnWidths = Array.from(
    { length: Math.ceil(names.length / rows) },
    (_, column) =>
      Math.max(
        ...names
          .slice(column * rows, (column + 1) * rows)
          .map(({ width, shrink }) => width * shrink),
      ),
  );
  const neededWidth = columnWidths.reduce((sum, width) => sum + width, 0);
  const shrinkAll = Math.min(
    1,
    (panel.width - (columnWidths.length - 1) * list.columnGap) / neededWidth,
  );

  return (
    <div
      style={{
        position: "absolute",
        left: panel.left,
        top: list.top,
        display: "grid",
        gridAutoFlow: "column",
        gridTemplateRows: `repeat(${rows}, ${rowHeight}px)`,
        columnGap: list.columnGap,
        lineHeight: `${rowHeight}px`,
        whiteSpace: "nowrap",
      }}
    >
      {names.map(({ visit, name, shrink }) => (
        <div
          key={visit.area}
          style={{
            fontSize: fontSize * shrink * shrinkAll,
            fontWeight: weightOf(visit),
            color: visit.isNew ? colors.gold : colors.mutedText,
            opacity: visit.second <= second ? 1 : 0,
          }}
        >
          {name}
        </div>
      ))}
    </div>
  );
};

const weightOf = ({ isNew }: TimedTourVisit): number => (isNew ? 800 : 500);
