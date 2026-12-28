import { useEffect, useState } from "react";
import {
  AbsoluteFill,
  cancelRender,
  Sequence,
  staticFile,
  useDelayRender,
  useVideoConfig,
} from "remotion";
import { Dashboard } from "./Dashboard";
import { AroundTheWorld, Summary } from "./Finale";
import { MunicipalitySpotlight } from "./MunicipalitySpotlight";
import type { Scene } from "./scene";
import { loadScene } from "./scene";
import { Soundtrack } from "./Soundtrack";
import { SwissMap } from "./SwissMap";
import { colors, fontFamily } from "./theme";
import { chapters } from "./timeline";
import { Title } from "./Title";

export const GeoQuestVideo = () => (
  <>
    <Soundtrack />
    <GeoQuestPictures />
  </>
);

export const GeoQuestPictures = () => {
  const { fps } = useVideoConfig();
  const scene = useScene();
  if (!scene) {
    return null;
  }

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.background,
        fontFamily,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <Sequence name="Karte">
        <SwissMap scene={scene} />
      </Sequence>
      <Sequence
        name="Anzeigen"
        durationInFrames={(chapters.finaleStart + 1) * fps}
      >
        <Dashboard scene={scene} />
      </Sequence>
      <Sequence
        name="Titel"
        durationInFrames={chapters.firstMunicipalityStart * fps}
      >
        <Title timeline={scene.timeline} />
      </Sequence>
      {scene.timeline.spotlights.map((spotlight) => (
        <Sequence
          key={spotlight.title}
          name={spotlight.title}
          from={spotlight.start * fps}
          durationInFrames={(spotlight.end - spotlight.start) * fps}
        >
          <MunicipalitySpotlight spotlight={spotlight} />
        </Sequence>
      ))}
      <Sequence
        name="Um die Welt"
        from={chapters.worldStart * fps}
        durationInFrames={(chapters.summaryStart - chapters.worldStart) * fps}
      >
        <AroundTheWorld scene={scene} />
      </Sequence>
      <Sequence
        name="Schlussbild"
        from={chapters.summaryStart * fps}
        durationInFrames={(chapters.end - chapters.summaryStart) * fps}
      >
        <Summary scene={scene} />
      </Sequence>
    </AbsoluteFill>
  );
};

const useScene = (): Scene | undefined => {
  const { delayRender, continueRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Loading journey and relief"));
  const [scene, setScene] = useState<Scene>();

  useEffect(() => {
    loadScene(staticFile("journey.json"), staticFile("relief.jpg"))
      .then((loadedScene) => {
        setScene(loadedScene);
        continueRender(handle);
      })
      .catch(cancelRender);
  }, [continueRender, handle]);

  return scene;
};
