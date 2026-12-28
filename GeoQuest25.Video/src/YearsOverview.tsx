import { measureText } from "@remotion/layout-utils";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { Scene } from "./scene";
import { colors, fontFamily, formatDayAndMonth, formatNumber } from "./theme";
import type { Highlight, Timeline } from "./timeline";
import { visitsByYear } from "./timeline";

const width = 3600;
const height = 840;
const lineY = 575;
const drawSeconds = { start: 0.8, end: 6 };
const fadeInDays = 100;

const flag = { height: 148, gap: 22, padding: 30, poleBelow: 46 };
const flagTitle = { fontFamily, fontWeight: 500, fontSize: 42 };
const flagText = { fontFamily, fontWeight: 800, fontSize: 58 };

type Flag = Highlight & {
  readonly x: number;
  readonly width: number;
  readonly level: number;
};

export const YearsOverview = ({ scene }: { readonly scene: Scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { timeline } = scene;
  const years = visitsByYear(timeline);
  const start = startOfYear(years[0].year);
  const end = startOfYear(years.at(-1)!.year + 1);
  const xOf = (time: number) => interpolate(time, [start, end], [0, width]);

  const drawnUntil = interpolate(
    frame,
    [drawSeconds.start * fps, drawSeconds.end * fps],
    [start, Date.parse(timeline.tours.at(-1)!.date)],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.quad),
    },
  );
  const opacityAt = (time: number) =>
    interpolate(
      drawnUntil,
      [time - fadeInDays * millisecondsPerDay, time],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
    );

  return (
    <svg
      width={width}
      height={height}
      style={{ overflow: "visible", marginTop: 30 }}
    >
      <text
        x={width / 2}
        y={lineY + 254}
        textAnchor="middle"
        fontSize={58}
        fontWeight={500}
        fill={colors.mutedText}
      >
        neue Gemeinden pro Jahr
      </text>

      {placeFlags(highlightsOf(scene), xOf).map((placedFlag) => (
        <g
          key={placedFlag.title}
          opacity={opacityAt(Date.parse(placedFlag.date))}
        >
          <FlagOnPole flagOnLine={placedFlag} />
        </g>
      ))}

      <line
        x1={0}
        x2={width}
        y1={lineY}
        y2={lineY}
        stroke={colors.mutedText}
        strokeOpacity={0.35}
        strokeWidth={8}
        strokeLinecap="round"
      />
      <line
        x1={0}
        x2={xOf(drawnUntil)}
        y1={lineY}
        y2={lineY}
        stroke={colors.gold}
        strokeWidth={12}
        strokeLinecap="round"
      />
      {years.map(({ year, visits }) => {
        const middle = xOf((startOfYear(year) + startOfYear(year + 1)) / 2);
        return (
          <g
            key={year}
            textAnchor="middle"
            opacity={opacityAt(
              startOfYear(year) + fadeInDays * millisecondsPerDay,
            )}
          >
            <circle
              cx={xOf(startOfYear(year))}
              cy={lineY}
              r={16}
              fill={colors.gold}
            />
            <text
              x={middle}
              y={lineY + 78}
              fontSize={60}
              fontWeight={500}
              fill={colors.mutedText}
            >
              {year}
            </text>
            <text
              x={middle}
              y={lineY + 176}
              fontSize={100}
              fontWeight={800}
              fill={colors.text}
            >
              {formatNumber(visits)}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

const FlagOnPole = ({ flagOnLine }: { readonly flagOnLine: Flag }) => {
  const { x, level, title, text, date } = flagOnLine;
  const bottom = lineY - flag.poleBelow - level * (flag.height + flag.gap);
  const top = bottom - flag.height;
  const left = x - flagOnLine.width;
  return (
    <g style={{ textShadow: "none", fontVariantNumeric: "normal" }}>
      <line
        x1={x - 3}
        x2={x - 3}
        y1={bottom - 30}
        y2={lineY}
        stroke={colors.gold}
        strokeWidth={6}
      />
      <circle cx={x - 3} cy={lineY} r={18} fill={colors.text} />
      <rect
        x={left}
        y={top}
        width={flagOnLine.width}
        height={flag.height}
        rx={20}
        fill={colors.gold}
      />
      <text
        x={left + flag.padding}
        y={top + 56}
        {...flagTitle}
        fill={colors.background}
      >
        {describeTitle({ title, date })}
      </text>
      <text
        x={left + flag.padding}
        y={top + 119}
        {...flagText}
        fill={colors.background}
      >
        {text}
      </text>
    </g>
  );
};

const millisecondsPerDay = 24 * 60 * 60 * 1000;

const startOfYear = (year: number): number => Date.UTC(year, 0, 1);

const describeTitle = ({
  title,
  date,
}: Pick<Highlight, "title" | "date">): string =>
  `${title}, ${formatDayAndMonth(date)}`;

const highlightsOf = ({ journey, timeline }: Scene): Highlight[] => [
  ...timeline.callouts,
  lastMunicipalityOf(journey.areas, timeline),
];

const lastMunicipalityOf = (
  areas: Scene["journey"]["areas"],
  { visits, tours }: Timeline,
): Highlight => {
  const lastVisit = visits.at(-1)!;
  return {
    date: tours[lastVisit.tour].date,
    title: "Letzte Gemeinde",
    text: areas[lastVisit.area].name,
  };
};

const placeFlags = (
  highlights: readonly Highlight[],
  xOf: (time: number) => number,
): Flag[] => {
  const flags: Flag[] = [];
  for (const highlight of highlights) {
    const x = xOf(Date.parse(highlight.date));
    const flagWidth = widthOf(highlight);
    const coveredLevels = flags
      .filter((placed) => placed.x + flag.gap > x - flagWidth)
      .map((placed) => placed.level);
    flags.push({
      ...highlight,
      x,
      width: flagWidth,
      level: Math.max(-1, ...coveredLevels) + 1,
    });
  }
  return flags;
};

const widthOf = (highlight: Highlight): number =>
  2 * flag.padding +
  Math.max(
    measureText({ text: describeTitle(highlight), ...flagTitle }).width,
    measureText({ text: highlight.text, ...flagText }).width,
  );
