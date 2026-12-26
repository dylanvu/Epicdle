import { Anchor, Button, Text } from "@mantine/core";
import styles from "./page.module.css";
import EpicdleTitle from "@/components/Text/Epicdle/EpicdleTitle";
import SongLyrics from "@/components/modals/SongLyrics";
import { PRIMARY_COLOR } from "@/config/theme";
import { SUPPORT_EMAIL } from "@/constants";

export default function NotFound() {
  return (
    <main className={styles.page}>
      <EpicdleTitle />
      <SongLyrics mtOverride={null}>
        <div>Agh, my head</div>
        <div>Where are we?</div>
      </SongLyrics>
      <div>
        Oops! You somehow opened the bag of winds and got blown to this webpage.
      </div>
      <Button component="a" href="/" size="lg" color={PRIMARY_COLOR}>
        Take me back to Ithaca
      </Button>
      <Text ta="center">
        If a button or link on Epicdle brought you here, I missed something! Please let me know at{" "}
        <Anchor href={`mailto:${SUPPORT_EMAIL}`} c="inherit" fw={700} underline="always">
          {SUPPORT_EMAIL}
        </Anchor>{" "}
        so I can fix it.
      </Text>
    </main>
  );
}
