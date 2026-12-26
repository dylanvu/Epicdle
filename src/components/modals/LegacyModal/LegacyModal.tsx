import {
  Button,
  Modal,
  Title,
  Stack,
  Tabs,
  Text,
} from "@mantine/core";
import { UseDisclosureHandlers } from "@mantine/hooks";
import styles from "./LegacyModal.module.css";
import { PRIMARY_COLOR } from "@/config/theme";
import { useButtonSound } from "@/hooks/audio/useButtonSound";
import ModalTitle from "../ModalTitle";
import { MODE_LIST } from "@/config/modes";
import { MODE_FLAVOR } from "@/config/modeFlavor";
import { getAvailableLegacyDates, hasLegacyDates } from "./legacyDateUtils";
import YearAccordion from "./LegacyTabContent/YearAccordion";

export default function LegacyModal({
  openState,
  modalHandler,
}: {
  openState: boolean;
  modalHandler: UseDisclosureHandlers;
}) {
  const playButtonSound = useButtonSound();

  return (
    <Modal
      opened={openState}
      onClose={() => {
        modalHandler.close();
        playButtonSound();
      }}
      title={<ModalTitle>Legacy Mode</ModalTitle>}
      className={styles.about}
      lockScroll={false}
      size="lg"
    >
      <Stack gap="xs">
        <Title order={4}>Play Past Epicdles</Title>
        <Tabs defaultValue={MODE_LIST[0].id} variant="default" color={PRIMARY_COLOR}>
          <Tabs.List>
            {MODE_LIST.map((mode) => (
              <Tabs.Tab key={mode.id} value={mode.id} leftSection={MODE_FLAVOR[mode.id].icon}>
                {mode.name}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          {MODE_LIST.map((mode) => (
            <Tabs.Panel key={mode.id} value={mode.id}>
              {hasLegacyDates(mode.id) ? (
                <Stack gap="md" mt="sm">
                  {getAvailableLegacyDates(mode.id).years.map((yearData) => (
                    <YearAccordion
                      key={yearData.year}
                      year={yearData.year}
                      months={yearData.months}
                      mode={mode.id}
                    />
                  ))}
                </Stack>
              ) : (
                <Text c="dimmed" ta="center" mt="md">
                  No legacy games available yet. Check back tomorrow!
                </Text>
              )}
            </Tabs.Panel>
          ))}
        </Tabs>
        <Button
          onClick={() => {
            modalHandler.close();
            playButtonSound();
          }}
          mt="md"
          w="100%"
          color={PRIMARY_COLOR}
        >
          Close
        </Button>
      </Stack>
    </Modal>
  );
}
