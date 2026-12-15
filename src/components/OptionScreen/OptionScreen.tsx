import type { ListOption } from "../OptionList";

import { Box, Text } from "ink";
import { useMemo } from "react";

import { useGoBack } from "@/hooks/useGoBack";
import { useOptionListInput } from "@/hooks/useOptionListInput";

import { Container } from "../Container";
import { Footer } from "../Footer";
import { Header } from "../Header";
import { OptionList, createOptionInputSchema } from "../OptionList";

type Props<T extends ListOption> = {
  title: string;
  /** The choices made on earlier screens, shown as breadcrumbs before the title. */
  trail?: readonly string[];
  options: readonly T[];
  /** Option highlighted when the screen opens. */
  initialIndex?: number;
  /** Footer hint for `Esc`, for example "esc Back to Menu". */
  backHint: string;
  /** Shown under the options, such as why a choice was refused. */
  error?: string | null;
  onSelect: (option: T) => void;
};

/**
 * A screen with one list of options, chosen by number or with the arrow
 * keys. `Esc` and `q` go back.
 */
export const OptionScreen = <T extends ListOption>({
  title,
  trail,
  options,
  initialIndex,
  backHint,
  error = null,
  onSelect,
}: Props<T>) => {
  useGoBack();

  const selectIndex = (index: number) => {
    const option = options[index];
    if (option) onSelect(option);
  };

  const { selectedIndex, arrowNav } = useOptionListInput({
    count: options.length,
    initialIndex,
    onSelect: selectIndex,
  });

  const validationSchema = useMemo(
    () => createOptionInputSchema(options.length),
    [options.length],
  );

  const handleSubmit = (value: string) => {
    if (isNaN(+value)) return;
    selectIndex(+value - 1);
  };

  return (
    <>
      <Container>
        <Header label={title} trail={trail} />
        <OptionList
          options={options}
          selectedIndex={selectedIndex}
          arrowNav={arrowNav}
        />
        {error && (
          <Box marginTop={1}>
            <Text color="red">{error}</Text>
          </Box>
        )}
      </Container>

      <Footer
        onSubmit={handleSubmit}
        hints={[`Type 1-${options.length} to select`, backHint]}
        arrowNavHints={["↑↓ Navigate", "Enter Select", backHint]}
        validationSchema={validationSchema}
      />
    </>
  );
};
