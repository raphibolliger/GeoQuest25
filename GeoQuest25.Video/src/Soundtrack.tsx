import { Audio } from "@remotion/media";
import { staticFile } from "remotion";

export const Soundtrack = () => (
  <Audio name="Musik" src={staticFile("music.wav")} />
);
