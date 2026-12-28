import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { colors, formatNumber } from "./theme";
import type { Timeline } from "./timeline";

const width = 3200;
const plot = { left: 190, right: 3010, top: 90, bottom: 590 };
const height = 760;
const gridStep = 500;
const drawSeconds = { start: 0.8, end: 6 };

type HistoryPoint = {
  readonly time: number;
  readonly count: number;
};

export const MunicipalityHistory = ({
  timeline,
}: {
  readonly timeline: Timeline;
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const firstYear = Number(timeline.activities[0].date.slice(0, 4));
  const lastYear = Number(timeline.activities.at(-1)!.date.slice(0, 4));
  const total = timeline.visits.length;

  const xOf = (time: number) =>
    interpolate(
      time,
      [startOfYear(firstYear), startOfYear(lastYear + 1)],
      [plot.left, plot.right],
    );
  const yOf = (count: number) =>
    interpolate(count, [0, total], [plot.bottom, plot.top]);

  const history = cumulativeHistory(timeline);
  const drawnUntil = interpolate(
    frame,
    [drawSeconds.start * fps, drawSeconds.end * fps],
    [startOfYear(firstYear), history.at(-1)!.time],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.quad),
    },
  );
  const drawnCount =
    history.findLast(({ time }) => time <= drawnUntil)?.count ?? 0;
  const line = stepPath(history, drawnUntil, xOf, yOf);
  const head = { x: xOf(drawnUntil), y: yOf(drawnCount) };

  return (
    <svg
      width={width}
      height={height}
      style={{ overflow: "visible", marginTop: 40 }}
    >
      {gridCounts(total).map((count) => (
        <g key={count}>
          <line
            x1={plot.left}
            x2={plot.right}
            y1={yOf(count)}
            y2={yOf(count)}
            stroke={colors.mutedText}
            strokeOpacity={count === 0 ? 0.7 : 0.22}
            strokeWidth={count === 0 ? 4 : 3}
          />
          <text
            x={plot.left - 30}
            y={yOf(count) + 18}
            textAnchor="end"
            fontSize={50}
            fontWeight={500}
            fill={colors.mutedText}
          >
            {formatNumber(count)}
          </text>
        </g>
      ))}

      <path
        d={`${line}V${plot.bottom}H${plot.left}Z`}
        fill={colors.visited}
        fillOpacity={0.25}
      />
      <path
        d={line}
        fill="none"
        stroke={colors.gold}
        strokeWidth={10}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle
        cx={head.x}
        cy={head.y}
        r={20}
        fill={colors.gold}
        stroke={colors.background}
        strokeWidth={6}
      />
      <text
        x={head.x - 40}
        y={head.y - 26}
        textAnchor="end"
        fontSize={88}
        fontWeight={800}
        fill={colors.text}
      >
        {formatNumber(drawnCount)}
      </text>

      {visitsByYear(timeline, firstYear, lastYear).map(({ year, visits }) => (
        <g
          key={year}
          textAnchor="middle"
          opacity={interpolate(
            drawnUntil,
            [startOfYear(year), startOfYear(year) + halfYear],
            [0.3, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
          )}
        >
          <text
            x={xOf(startOfYear(year) + halfYear)}
            y={plot.bottom + 72}
            fontSize={58}
            fontWeight={500}
            fill={colors.mutedText}
          >
            {year}
          </text>
          <text
            x={xOf(startOfYear(year) + halfYear)}
            y={plot.bottom + 148}
            fontSize={68}
            fontWeight={800}
            fill={colors.text}
          >
            +{formatNumber(visits)}
          </text>
        </g>
      ))}
    </svg>
  );
};

const startOfYear = (year: number): number => Date.UTC(year, 0, 1);
const halfYear = (startOfYear(2018) - startOfYear(2017)) / 2;

const cumulativeHistory = ({ tours }: Timeline): HistoryPoint[] => {
  let count = 0;
  return tours.map((tour) => {
    count += tour.visits.length;
    return { time: Date.parse(tour.date), count };
  });
};

const stepPath = (
  history: readonly HistoryPoint[],
  until: number,
  xOf: (time: number) => number,
  yOf: (count: number) => number,
): string =>
  history
    .filter(({ time }) => time <= until)
    .map(({ time, count }) => `H${xOf(time)}V${yOf(count)}`)
    .join("")
    .replace(/^/, `M${plot.left} ${plot.bottom}`)
    .concat(`H${xOf(until)}`);

const gridCounts = (total: number): number[] =>
  Array.from(
    { length: Math.floor(total / gridStep) + 1 },
    (_, index) => index * gridStep,
  );

const visitsByYear = (
  { tours }: Timeline,
  firstYear: number,
  lastYear: number,
): { year: number; visits: number }[] =>
  Array.from({ length: lastYear - firstYear + 1 }, (_, index) => {
    const year = firstYear + index;
    return {
      year,
      visits: tours
        .filter((tour) => tour.date.startsWith(`${year}-`))
        .reduce((sum, tour) => sum + tour.visits.length, 0),
    };
  });
