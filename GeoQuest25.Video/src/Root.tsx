import { Composition } from "remotion";
import { GeoQuestVideo } from "./GeoQuestVideo";
import { calculateLongMetadata, LongVideo } from "./long/LongVideo";
import { chapters } from "./timeline";

const fps = 60;

export const RemotionRoot = () => (
  <>
    <Composition
      id="GeoQuest25"
      component={GeoQuestVideo}
      durationInFrames={chapters.end * fps}
      fps={fps}
      width={3840}
      height={2160}
    />
    <Composition
      id="GeoQuest25Long"
      component={LongVideo}
      calculateMetadata={calculateLongMetadata}
      defaultProps={{ journeySeconds: 0 }}
      width={3840}
      height={2160}
    />
  </>
);
