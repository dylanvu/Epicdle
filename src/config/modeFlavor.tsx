import { ReactNode } from "react";
import { Text } from "@mantine/core";
import { IconBow, IconSword } from "@tabler/icons-react";
import { MAX_GUESSES } from "@/constants";
import { LEGENDARY_BOTTOM_GRADIENT_COLOR } from "@/config/theme";
import { ModeId } from "@/config/modes";
import type { GifName } from "@/components/modals/ModalGif/ModalGif";

interface Gif {
  fileName: GifName;
  alt: string;
}

export interface ModeFlavor {
  icon: ReactNode;
  /** Background gradient and accent color; null for the plain background */
  color: string | null;
  /** Small text under the Epicdle title, e.g. "Legend" */
  titleTag: string | null;
  tutorial: { gif: Gif; lyrics: ReactNode };
  win: { gif: Gif; lyrics: ReactNode };
  /** dayWord is "today's" or "this day's" (legacy) */
  lose: { title: string; gif: Gif; lyrics: (dayWord: string) => ReactNode };
}

export const MODE_FLAVOR: Record<ModeId, ModeFlavor> = {
  classic: {
    icon: <IconBow />,
    color: null,
    titleTag: null,
    tutorial: {
      gif: { fileName: "Boar", alt: "Warrior of the Mind Animatic - Boar Scene" },
      lyrics: (
        <>
          <Text>You have a challenge, a test of skill</Text>
          <Text>A song to name that will assess your will</Text>
          <Text>
            There are
            <Text fw={700} span>
              {" "}
              {MAX_GUESSES.toString()} tries{" "}
            </Text>
            to reach win's thrill
          </Text>
          <Text>A mistold guess allows the song to fill</Text>
        </>
      ),
    },
    win: {
      gif: { fileName: "WarriorOfTheMind", alt: "Warrior of the Mind Animatic" },
      lyrics: (
        <Text>
          You are a{" "}
          <Text fw={700} span>
            warrior of the mind
          </Text>
          !
        </Text>
      ),
    },
    lose: {
      title: "Thunder...",
      gif: { fileName: "ThunderBringer", alt: "Zeus ending Odysseus' crew" },
      lyrics: () => <Text>Thunder, bring her through the wringer!</Text>,
    },
  },
  legend: {
    icon: <IconSword />,
    color: LEGENDARY_BOTTOM_GRADIENT_COLOR,
    titleTag: "Legend",
    tutorial: {
      gif: { fileName: "Legend", alt: "Legendary - Telemachus Animatic" },
      lyrics: (
        <>
          <Text>Give me rhythms and a drumbeat</Text>
          <Text>Give me tempos and a motif</Text>
          <Text>Without the lyrics, songs are scary</Text>
          <Text>But I wanna be legendary!</Text>
        </>
      ),
    },
    win: {
      gif: { fileName: "LegendaryWin", alt: "Telemachus slaying suitors" },
      lyrics: (
        <Text>
          You came{" "}
          <Text fw={700} span>
            prepared
          </Text>
          !
        </Text>
      ),
    },
    lose: {
      title: "Ouch!",
      gif: { fileName: "LegendModeLoss", alt: "Telemachus getting beat up by Antonius" },
      lyrics: (dayWord) => <Text>Ooooh, maybe {dayWord} song was a bit too hard...</Text>,
    },
  },
};
