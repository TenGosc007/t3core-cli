import { Text } from "ink";
import { useCallback } from "react";

import { NavList } from "../NavList";

export type ListOption = {
  label: string;
  /** Short explanation shown after the label. */
  description?: string;
};

type Props<T extends ListOption> = {
  options: readonly T[];
  selectedIndex: number;
  arrowNav: boolean;
};

export const OptionList = <T extends ListOption>({
  options,
  selectedIndex,
  arrowNav,
}: Props<T>) => {
  const renderItem = useCallback(
    (option: T, index: number) => {
      const selected = arrowNav && index === selectedIndex;
      return (
        <Text>
          <Text bold={selected} color={selected ? "cyan" : undefined}>
            {option.label}
          </Text>
          {option.description ? (
            <Text dimColor> · {option.description}</Text>
          ) : null}
        </Text>
      );
    },
    [arrowNav, selectedIndex],
  );

  return (
    <NavList
      style={{ marginTop: 1 }}
      arrowNav={arrowNav}
      selectedIndex={selectedIndex}
      data={options}
      keyExtractor={(option) => option.label}
      renderItem={renderItem}
    />
  );
};
