import { SONG_LIST } from "@/constants";
import { Song } from "@/interfaces/interfaces";

export type ModeId = "classic" | "legend";

export interface GameMode {
  /** Also the URL segment for legacy mode: /legacy/<id> */
  id: ModeId;
  musical: string;
  /** Legacy picker tab */
  name: string;
  menuLabel: string;
  /** Goes after "Epicdle" in the share text */
  shareLabel: string;
  songs: Song[];
  /** Firestore collection, Firebase Storage folder and R2 bucket. Never rename: it holds the answer history. */
  collection: string;
  /** Part of the seed that picks each day's song. Never change: it would change past and future picks. */
  seedSalt: string;
  /** Day 1, used for legacy dates and the share number */
  startDate: Date;
  apiBase: string;
  pagePath: string;
}

export const MODES: Record<ModeId, GameMode> = {
  classic: {
    id: "classic",
    musical: "Epic: The Musical",
    name: "Classic",
    menuLabel: "Classic (Original)",
    shareLabel: "",
    songs: SONG_LIST,
    collection: "epic-the-musical",
    seedSalt: "",
    startDate: new Date("2025-11-05T00:00:00.000Z"),
    apiBase: "/api/game",
    pagePath: "/game",
  },
  legend: {
    id: "legend",
    musical: "Epic: The Musical",
    name: "Legend",
    menuLabel: "Legend (Instrumentals)",
    shareLabel: "Legend Mode",
    songs: SONG_LIST,
    collection: "epic-the-musical-instrumental",
    seedSalt: "-instrumental",
    startDate: new Date("2026-01-09T00:00:00.000Z"),
    apiBase: "/api/instrumental",
    pagePath: "/legend",
  },
};

export const MODE_LIST = Object.values(MODES);

export function isModeId(id: string): id is ModeId {
  return Object.hasOwn(MODES, id);
}
