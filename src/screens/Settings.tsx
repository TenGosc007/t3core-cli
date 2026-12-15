import { Box, Text } from "ink";
import { useCallback } from "react";

import { ConfirmQuestion } from "@/components/ConfirmQuestion";
import { Container } from "@/components/Container";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { SETTINGS_OPTIONS } from "@/features/Settings/constants/settingsOptions";
import { useClearRecordsConfirm } from "@/features/Settings/hooks/useClearRecordsConfirm";
import { useSettingsToggleOption } from "@/features/Settings/hooks/useSettingsToggleOption";
import { settingsInputSchema } from "@/features/Settings/validation";
import { useGoBack } from "@/hooks/useGoBack";

import { SettingsView } from "../features/Settings/Settings";

export const Settings = () => {
  // "Clear records" asks first; while it asks, only the answer counts.
  const clearRecords = useClearRecordsConfirm();
  useGoBack({ isActive: !clearRecords.isConfirming });

  const { toggleOption } = useSettingsToggleOption(clearRecords.ask);
  const { dismiss } = clearRecords;
  const selectOption = useCallback(
    (index: number) => {
      dismiss();
      toggleOption(index);
    },
    [dismiss, toggleOption],
  );

  const handleOptionSelect = (value: string) => {
    if (isNaN(+value)) return;
    selectOption(+value - 1);
  };

  return (
    <>
      <Container>
        <Header label="Settings" />
        <SettingsView
          onSelect={selectOption}
          isActive={!clearRecords.isConfirming}
        />
        {clearRecords.isCleared && (
          <Box marginTop={1}>
            <Text color="green">Records cleared</Text>
          </Box>
        )}
      </Container>

      {clearRecords.isConfirming ? (
        <ConfirmQuestion question="Clear all records?" />
      ) : (
        <Footer
          onSubmit={handleOptionSelect}
          hints={[
            `Type 1-${SETTINGS_OPTIONS.length} to toggle`,
            "esc Back to Menu",
          ]}
          arrowNavHints={["↑↓ Navigate", "Enter Toggle", "esc Back to Menu"]}
          validationSchema={settingsInputSchema}
        />
      )}
    </>
  );
};
