"use client";
import { Button, Stack, Text } from "@mantine/core";
import { PRIMARY_COLOR } from "@/config/theme";
import { useButtonSound } from "@/hooks/audio/useButtonSound";
import { useDisclosure } from "@mantine/hooks";
import DisclaimerModal from "@/components/modals/DisclaimerModal/DisclaimerModal";
import LegacyModal from "@/components/modals/LegacyModal/LegacyModal";
import { IconBook } from "@tabler/icons-react";
import { useIsMobile } from "@/hooks/useIsMobile";
import { GameMode, MODE_LIST } from "@/config/modes";
import { MODE_FLAVOR } from "@/config/modeFlavor";

function ModeButton({ mode, width }: { mode: GameMode; width: string }) {
  const playButtonSound = useButtonSound(() => {
    window.location.href = mode.pagePath;
  });
  return (
    <Button
      onClick={() => playButtonSound()}
      size="lg"
      w={width}
      variant="filled"
      component="a"
      color={PRIMARY_COLOR}
      leftSection={MODE_FLAVOR[mode.id].icon}
    >
      {mode.menuLabel}
    </Button>
  );
}

export default function Menu() {
  const [openedAbout, aboutHandler] = useDisclosure(false);
  const [openedLegacy, legacyHandler] = useDisclosure(false);
  const isMobile = useIsMobile();

  const buttonWidth = isMobile ? "80%" : "50%"

  const playAboutButtonSound = useButtonSound();
  return (
    <Stack mt="md" justify="center" align="center" ml="auto" mr="auto">
      <DisclaimerModal openState={openedAbout} modalHandler={aboutHandler} />
      <LegacyModal openState={openedLegacy} modalHandler={legacyHandler} />
      {MODE_LIST.map((mode) => (
        <ModeButton key={mode.id} mode={mode} width={buttonWidth} />
      ))}
      <Button
        onClick={() => {
          playAboutButtonSound();
          legacyHandler.open();
        }}
        size="lg"
        w={buttonWidth}
        variant="filled"
        component="a"
        color={PRIMARY_COLOR}
        leftSection={<IconBook />}
      >
        Legacy (Past Epicdles)
      </Button>
      <Button
        size="lg"
        w={buttonWidth}
        variant="outline"
        onClick={() => {
          playAboutButtonSound();
          aboutHandler.open();
        }}
        color={PRIMARY_COLOR}
      >
        Credits & Disclaimer
      </Button>
      <Text>
        All rights to the original music, sound effects, and album art belong to
        their respective owners.
      </Text>
      <Text>Please see the credits section for attributions.</Text>
    </Stack>
  );
}
