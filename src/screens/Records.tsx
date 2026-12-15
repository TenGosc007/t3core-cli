import { Box } from "ink";

import { Container } from "@/components/Container";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { RANKED_LEVEL_DETAILS, RANKED_LEVEL_ICONS } from "@/features/RankedLevel";
import {
  RECORD_CATEGORIES,
  RecordCategoryTabs,
  recordCategoryInputSchema,
  RecordsTable,
  useRecordCategory,
  useRecordEntries,
} from "@/features/Records";
import { useGoBack } from "@/hooks/useGoBack";
import { MAX_RECORDS } from "@/services/rankings";

export const Records = () => {
  useGoBack();
  const { index, selectNumber } = useRecordCategory();
  const category = RECORD_CATEGORIES[index];
  const entries = useRecordEntries(category?.key ?? null);
  const label = category
    ? `Records · ${category.boardLabel} · ${RANKED_LEVEL_DETAILS[category.level].label}`
    : "Records";

  return (
    <>
      <Container>
        <Header label={label} />
        <Box marginTop={1}>
          <RecordCategoryTabs index={index} levelIcons={RANKED_LEVEL_ICONS} />
        </Box>
        {/* A header row and 10 entries, so switching tables keeps the height. */}
        <Box marginTop={1} minHeight={MAX_RECORDS + 1}>
          <RecordsTable entries={entries} />
        </Box>
      </Container>

      <Footer
        onSubmit={selectNumber}
        hints={[
          `Type 1-${RECORD_CATEGORIES.length} to choose a table`,
          "esc Back to Menu",
        ]}
        arrowNavHints={["←→ Switch table", "esc Back to Menu"]}
        validationSchema={recordCategoryInputSchema}
      />
    </>
  );
};
