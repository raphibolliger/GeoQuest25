import { useLayoutEffect, useMemo, useRef } from "react";
import type { Camera } from "../camera";
import { mapOrigin } from "../scene";
import { colors } from "../theme";
import { freeArea, picture } from "./long-camera";
import type { LongScene } from "./long-scene";
import type { Day } from "./long-timeline";

const size = { width: 540, height: 344 };
const metersPerPixel = 668;
const center = { east: 2_660_000, north: 1_185_500 };

export const OverviewMap = ({
  scene,
  day,
  camera,
}: {
  readonly scene: LongScene;
  readonly day: Day;
  readonly camera: Camera;
}) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const visitedBefore = useMemo(
    () => drawVisitedAreas(scene, day),
    [scene, day],
  );

  useLayoutEffect(() => {
    const context = canvas.current!.getContext("2d")!;
    context.clearRect(0, 0, size.width, size.height);
    context.drawImage(visitedBefore, 0, 0);
    const scale = camera.metersPerPixel / metersPerPixel;
    const left =
      size.width / 2 +
      (camera.center.east - center.east) / metersPerPixel +
      (freeArea.left - picture.width / 2) * scale;
    const top =
      size.height / 2 -
      (camera.center.north - center.north) / metersPerPixel +
      (freeArea.top - picture.height / 2) * scale;
    context.strokeStyle = colors.gold;
    context.lineWidth = 5;
    context.strokeRect(
      left,
      top,
      (freeArea.right - freeArea.left) * scale,
      (freeArea.bottom - freeArea.top) * scale,
    );
  }, [visitedBefore, camera]);

  return <canvas ref={canvas} {...size} />;
};

const drawVisitedAreas = (
  { areas }: LongScene,
  { start }: Day,
): HTMLCanvasElement => {
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d")!;
  context.setTransform(
    1 / metersPerPixel,
    0,
    0,
    -1 / metersPerPixel,
    size.width / 2 + (mapOrigin.east - center.east) / metersPerPixel,
    size.height / 2 - (mapOrigin.north - center.north) / metersPerPixel,
  );
  context.lineWidth = metersPerPixel;
  for (const { path, firstVisitSecond } of areas) {
    context.fillStyle = firstVisitSecond <= start ? "#3b74ee" : "#3a4560";
    context.strokeStyle = context.fillStyle;
    context.fill(path, "evenodd");
    context.stroke(path);
  }
  return canvas;
};
