import { useLayoutEffect, useRef } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { cameraAt } from "./camera";
import { drawMap } from "./draw-map";
import type { Scene } from "./scene";

export const SwissMap = ({ scene }: { readonly scene: Scene }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const second = frame / fps;

  useLayoutEffect(() => {
    const context = canvas.current!.getContext("2d")!;
    drawMap(context, scene, cameraAt(second, scene.lastVisit), second);
  }, [scene, second]);

  return <canvas ref={canvas} width={width} height={height} />;
};
