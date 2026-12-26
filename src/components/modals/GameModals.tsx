import { IYouTubeVideo, Song } from "@/interfaces/interfaces";
import { UseDisclosureHandlers } from "@mantine/hooks";
import { Dispatch, SetStateAction } from "react";
import TutorialModal from "./TutorialModal/TutorialModal";
import SongListModal from "./SongListModal/SongListModal";
import WinModal from "./WinModal/WinModal";
import LoseModal from "./LoseModal/LoseModal";
import DisclaimerModal from "./DisclaimerModal/DisclaimerModal";
import { GameMode } from "@/config/modes";

/**
 * Wrapper for all the game modals
 */
export default function GameModals({
  openedHelp,
  helpHandler,
  openedSearchModal,
  searchModalHandler,
  openedWinModal,
  winModalHandler,
  openedLoseModal,
  loseModalHandler,
  openedDisclaimerModal,
  disclaimerModalHandler,
  setSelectedSong,
  guesses,
  YouTubeVideo,
  mode,
  isLegacyMode,
}: {
  openedHelp: boolean;
  helpHandler: UseDisclosureHandlers;
  openedSearchModal: boolean;
  searchModalHandler: UseDisclosureHandlers;
  openedWinModal: boolean;
  winModalHandler: UseDisclosureHandlers;
  openedLoseModal: boolean;
  loseModalHandler: UseDisclosureHandlers;
  openedDisclaimerModal: boolean;
  disclaimerModalHandler: UseDisclosureHandlers;
  setSelectedSong: Dispatch<SetStateAction<Song | undefined>>;
  guesses: Song[];
  YouTubeVideo: IYouTubeVideo | null;
  mode: GameMode;
  isLegacyMode: boolean;
}) {
  return (
    <>
      <TutorialModal
        openState={openedHelp}
        modalHandler={helpHandler}
        mode={mode}
      />
      <SongListModal
        openState={openedSearchModal}
        modalHandler={searchModalHandler}
        setSelectedSong={setSelectedSong}
        guesses={guesses}
        songs={mode.songs}
      />
      <WinModal
        openState={openedWinModal}
        modalHandler={winModalHandler}
        guesses={guesses}
        YouTubeVideo={YouTubeVideo}
        mode={mode}
        isLegacyMode={isLegacyMode}
      />
      <LoseModal
        openState={openedLoseModal}
        modalHandler={loseModalHandler}
        guesses={guesses}
        mode={mode}
        isLegacyMode={isLegacyMode}
      />
      <DisclaimerModal
        openState={openedDisclaimerModal}
        modalHandler={disclaimerModalHandler}
      />
    </>
  );
}
