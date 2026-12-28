import type { ReactNode } from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CalculateMetadataFunction } from "remotion";
import {
  AbsoluteFill,
  cancelRender,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useDelayRender,
  useVideoConfig,
} from "remotion";
import { GeoQuestPictures } from "../GeoQuestVideo";
import { colors, fontFamily } from "../theme";
import { chapters } from "../timeline";
import { DayPanel } from "./DayPanel";
import { drawDay } from "./draw-day";
import type { DayScene, LongScene } from "./long-scene";
import {
  cameraOn,
  loadDayScene,
  loadLongJourney,
  loadLongScene,
} from "./long-scene";
import type { Day } from "./long-timeline";
import { buildLongTimeline, dayAt } from "./long-timeline";

const crossfadeSeconds = 0.6;
const journeyStart = chapters.journeyStart - crossfadeSeconds;
const endingStart = chapters.journeyEnd + 0.7;
const journeyUrl = staticFile("long-journey.json");

export type LongVideoProps = { readonly journeySeconds: number };

export const calculateLongMetadata: CalculateMetadataFunction<
  LongVideoProps
> = async ({ props }) => {
  const { end } = buildLongTimeline(await loadLongJourney(journeyUrl));
  const fps = 30;
  return {
    fps,
    durationInFrames: Math.ceil(
      (journeyStart + end + chapters.end - endingStart) * fps,
    ),
    props: { ...props, journeySeconds: end },
  };
};

export const LongVideo = ({ journeySeconds }: LongVideoProps) => {
  const { fps } = useVideoConfig();
  const journeyStartFrame = Math.round(journeyStart * fps);
  const journeyEndFrame = Math.round((journeyStart + journeySeconds) * fps);
  const crossfadeFrames = Math.round(crossfadeSeconds * fps);
  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.background,
        fontFamily,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <Sequence
        name="Einstieg"
        durationInFrames={journeyStartFrame + crossfadeFrames}
      >
        <GeoQuestPictures />
      </Sequence>
      <Sequence
        name="Tage"
        from={journeyStartFrame}
        durationInFrames={journeyEndFrame + crossfadeFrames - journeyStartFrame}
      >
        <FadeIn>
          <Days />
        </FadeIn>
      </Sequence>
      <Sequence name="Schluss" from={journeyEndFrame}>
        <FadeIn>
          <Sequence from={-Math.round(endingStart * fps)}>
            <GeoQuestPictures />
          </Sequence>
        </FadeIn>
      </Sequence>
    </AbsoluteFill>
  );
};

const FadeIn = ({ children }: { readonly children: ReactNode }) => {
  const second = useCurrentFrame() / useVideoConfig().fps;
  return (
    <AbsoluteFill
      style={{
        opacity: interpolate(second, [0, crossfadeSeconds], [0, 1], {
          extrapolateRight: "clamp",
        }),
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

const Days = () => {
  const second = useCurrentFrame() / useVideoConfig().fps;
  const scene = useLoaded("Loading the tours", () =>
    loadLongScene(journeyUrl, staticFile("relief.jpg")),
  );
  if (!scene) {
    return null;
  }
  const day = dayAt(scene.timeline, second);
  return <DayView key={day.index} scene={scene} day={day} second={second} />;
};

const DayView = ({
  scene,
  day,
  second,
}: {
  readonly scene: LongScene;
  readonly day: Day;
  readonly second: number;
}) => {
  const dayScene = useLoaded(`Loading day ${day.index}`, () =>
    loadDayScene(scene, day, staticFile(`long-relief/${day.index}.jpg`)),
  );
  const camera = cameraOn(scene, day, second);
  return (
    <>
      {dayScene && <DayMap scene={scene} dayScene={dayScene} second={second} />}
      <DayPanel scene={scene} day={day} camera={camera} second={second} />
    </>
  );
};

const DayMap = ({
  scene,
  dayScene,
  second,
}: {
  readonly scene: LongScene;
  readonly dayScene: DayScene;
  readonly second: number;
}) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { width, height } = useVideoConfig();

  useLayoutEffect(() => {
    drawDay(
      canvas.current!.getContext("2d")!,
      scene,
      dayScene,
      cameraOn(scene, dayScene.day, second),
      second,
    );
  }, [scene, dayScene, second]);

  return (
    <canvas
      ref={canvas}
      width={width}
      height={height}
      style={{ position: "absolute" }}
    />
  );
};

const useLoaded = <Result,>(
  label: string,
  load: () => Promise<Result>,
): Result | undefined => {
  const { delayRender, continueRender } = useDelayRender();
  const [handle] = useState(() => delayRender(label));
  const [startLoading] = useState(() => load);
  const [result, setResult] = useState<Result>();

  useEffect(() => {
    startLoading()
      .then((loaded) => {
        setResult(loaded);
        continueRender(handle);
      })
      .catch(cancelRender);
  }, [continueRender, handle, startLoading]);

  return result;
};
