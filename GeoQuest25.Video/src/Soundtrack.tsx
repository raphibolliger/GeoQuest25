import { Audio } from "@remotion/media";
import { interpolate, staticFile, useVideoConfig } from "remotion";
import { chapters } from "./timeline";

const trackEndSecond = 203.5;
const fadeInSeconds = 1.5;

export const musicCredit =
  "Musik: «Pathfinder» von Scott Buckley (gekürzt), CC BY 4.0, www.scottbuckley.com.au";

export const Soundtrack = () => {
  const { fps } = useVideoConfig();
  return (
    <Audio
      name="Musik"
      src={staticFile("pathfinder.oga")}
      trimBefore={(trackEndSecond - chapters.end) * fps}
      volume={(frame) =>
        interpolate(frame, [0, fadeInSeconds * fps], [0, 1], {
          extrapolateRight: "clamp",
        })
      }
    />
  );
};
