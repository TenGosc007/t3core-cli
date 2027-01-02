import type * as BoardAdapter from "@/features/Game/components/Board/boardAdapter";
import type { BoardField } from "@/features/Game/engine/gameEngine";

import { render } from "ink";
import { PassThrough } from "node:stream";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Board } from "@/features/Game/components/Board/Board";
import { formatCell } from "@/features/Game/components/Board/boardAdapter";

// Every BoardItem render formats its label once, so the calls count renders.
vi.mock("@/features/Game/components/Board/boardAdapter", async (importOriginal) => {
  const actual = await importOriginal<typeof BoardAdapter>();
  return { ...actual, formatCell: vi.fn(actual.formatCell) };
});

const COLUMNS = 15;
const emptyBoard = (): BoardField[] =>
  Array.from({ length: COLUMNS * COLUMNS }, (_, index) => index + 1);

type BoardProps = Parameters<typeof Board>[0];

const renderBoard = (props: BoardProps) => {
  const stdout = Object.assign(new PassThrough(), { columns: 120, rows: 60 });
  const instance = render(createElement(Board, props), {
    stdout: stdout as unknown as NodeJS.WriteStream,
    debug: true,
    patchConsole: false,
  });
  return {
    rerender: (next: BoardProps) => instance.rerender(createElement(Board, next)),
    unmount: () => instance.unmount(),
  };
};

/** Cells rendered by `action`, after the previous renders were committed. */
const countCellRenders = async (action: () => void) => {
  vi.mocked(formatCell).mockClear();
  action();
  await new Promise((resolve) => setImmediate(resolve));
  return vi.mocked(formatCell).mock.calls.length;
};

describe("Board renders on 15x15", () => {
  let board: BoardField[];
  let view: ReturnType<typeof renderBoard>;

  beforeEach(async () => {
    board = emptyBoard();
    await countCellRenders(() => {
      view = renderBoard({ board, columns: COLUMNS, showNumbers: true, selectedCell: 0 });
    });
  });

  afterEach(() => {
    view.unmount();
  });

  it("renders every cell once on mount", async () => {
    view.unmount();
    expect(
      await countCellRenders(() => {
        view = renderBoard({ board, columns: COLUMNS, showNumbers: true, selectedCell: 0 });
      }),
    ).toBe(COLUMNS * COLUMNS);
  });

  it("re-renders only the two cells the cursor leaves and enters", async () => {
    expect(
      await countCellRenders(() =>
        view.rerender({ board, columns: COLUMNS, showNumbers: true, selectedCell: COLUMNS + 1 }),
      ),
    ).toBe(2);
  });

  it("re-renders only the cell a move fills", async () => {
    const next = board.map((field, index) => (index === 7 ? "O" : field));
    expect(
      await countCellRenders(() =>
        view.rerender({ board: next, columns: COLUMNS, showNumbers: true, selectedCell: 0 }),
      ),
    ).toBe(1);
  });

  it("re-renders only the cells the AI's latest move leaves and enters", async () => {
    const afterFirst = board.map((field, index) => (index === 7 ? "X" : field));
    await countCellRenders(() =>
      view.rerender({ board: afterFirst, columns: COLUMNS, showNumbers: true, selectedCell: 0, lastOpponentMove: 7 }),
    );
    const afterSecond = afterFirst.map((field, index) => (index === 8 ? "X" : field));
    expect(
      await countCellRenders(() =>
        view.rerender({ board: afterSecond, columns: COLUMNS, showNumbers: true, selectedCell: 0, lastOpponentMove: 8 }),
      ),
    ).toBe(2);
  });

  it("re-renders the cells of a winning line", async () => {
    const winningLines = [[0, 1, 2, 3, 4]];
    expect(
      await countCellRenders(() =>
        view.rerender({ board, columns: COLUMNS, showNumbers: true, selectedCell: 0, winningLines }),
      ),
    ).toBe(5);
  });

  it("re-renders every cell when they dim", async () => {
    expect(
      await countCellRenders(() =>
        view.rerender({ board, columns: COLUMNS, showNumbers: true, selectedCell: 0, dimColor: true }),
      ),
    ).toBe(COLUMNS * COLUMNS);
  });
});

describe("Board renders on 9x9 Ultimate", () => {
  /** Overlay with one small board, given by its first cell, to play in. */
  const activeAt = (first: number) => {
    const cells = [0, 1, 2, 9, 10, 11, 18, 19, 20].map((offset) => first + offset);
    return Array.from({ length: 81 }, (_, index) => ({
      isPlayable: cells.includes(index),
      isDrawn: false,
      wonBy: null,
    }));
  };

  it("re-renders only the small boards the next move leaves and enters", async () => {
    const board = Array.from({ length: 81 }, (_, index) => index + 1);
    const props = {
      board,
      columns: 9,
      showNumbers: false,
      selectedCell: -1,
      smallBoards: { rows: 3, columns: 3 },
    };
    let view: ReturnType<typeof renderBoard> | undefined;
    await countCellRenders(() => {
      view = renderBoard({ ...props, ultimateCells: activeAt(0) });
    });

    expect(
      await countCellRenders(() =>
        view?.rerender({ ...props, ultimateCells: activeAt(60) }),
      ),
    ).toBe(18);
    view?.unmount();
  });
});
