import type { IconType } from "react-icons";
import { FaSkiingNordic } from "react-icons/fa";
import {
  MdDirectionsBike,
  MdDirectionsRun,
  MdDirectionsWalk,
  MdDownhillSkiing,
  MdHiking,
  MdPool,
  MdRowing,
  MdSnowboarding,
} from "react-icons/md";
import type { Sport } from "./journey";

export const sportLabels: Readonly<
  Record<Sport, { readonly name: string; readonly Icon: IconType }>
> = {
  cycling: { name: "Velo", Icon: MdDirectionsBike },
  walking: { name: "Spazieren", Icon: MdDirectionsWalk },
  running: { name: "Joggen", Icon: MdDirectionsRun },
  hiking: { name: "Wandern", Icon: MdHiking },
  snowboarding: { name: "Snowboard", Icon: MdSnowboarding },
  skiing: { name: "Ski", Icon: MdDownhillSkiing },
  crossCountrySkiing: { name: "Langlauf", Icon: FaSkiingNordic },
  swimming: { name: "Schwimmen", Icon: MdPool },
  rowing: { name: "Rudern", Icon: MdRowing },
};
