import {
  DEFAULT_RECORD_NAME,
  MAX_NAME_LENGTH,
} from "../constants/recordsConstants";

const pad = (value: number) => String(value).padStart(2, "0");

/** A duration as `m:ss`, or `h:mm:ss` from an hour; seconds round down. */
export const formatDuration = (ms: number): string => {
  const totalSeconds = Math.max(Math.floor(ms / 1000), 0);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${minutes}:${pad(seconds)}`;
};

/** Seconds with one decimal, such as "6.0 s". */
export const formatSeconds = (ms: number): string =>
  `${(ms / 1000).toFixed(1)} s`;

/** A saved ISO date as a local `YYYY-MM-DD`, or "—" when it is not a date. */
export const formatDate = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/** Text without control or invisible characters, such as a pasted tab. */
const stripInvisible = (value: string): string => value.replace(/\p{C}/gu, "");

/** Characters as the user sees them: an emoji counts as one. */
const countCharacters = (value: string): number => Array.from(value).length;

/** A name without invisible characters, cut to 12 characters. */
export const sanitizeName = (value: string): string =>
  Array.from(stripInvisible(value)).slice(0, MAX_NAME_LENGTH).join("");

/**
 * The name after an edit: without invisible characters, or the previous
 * name when the edit would make it longer than 12 characters, so typing in
 * a full name never drops a character elsewhere.
 */
export const editName = (previous: string, next: string): string => {
  const cleaned = stripInvisible(next);
  return countCharacters(cleaned) <= MAX_NAME_LENGTH ? cleaned : previous;
};

/** The name to save: trimmed, or "Player" when nothing is left. */
export const getRecordName = (value: string): string =>
  sanitizeName(value).trim() || DEFAULT_RECORD_NAME;
