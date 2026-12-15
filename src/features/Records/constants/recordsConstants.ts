/** How long the finished board stays before the summary replaces it. */
export const SUMMARY_DELAY_MS = 2500;

/**
 * Enter starts a new ranked game only this long after the summary appears or
 * the name prompt is answered.
 */
export const PLAY_AGAIN_LOCK_MS = 1000;

/**
 * Enter starts a new ranked game only after this long without Enter or
 * space, so holding or repeating Enter never starts one.
 */
export const PLAY_AGAIN_QUIET_MS = 400;

/** Longest name in the records, in characters. */
export const MAX_NAME_LENGTH = 12;

/** The name saved when the prompt is left empty. */
export const DEFAULT_RECORD_NAME = "Player";
