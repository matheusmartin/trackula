import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import { dayText, shortDay } from '../../model/Format.js';

/** @import { Day } from '../../model/Day.js' */

/**
 * Today, for the text of a day alone. The App gives it to the main page. Null outside the main page, for example in a
 * test of one component: then a day has no year.
 */
export const TodayContext = createContext(/** @type {Day | null} */ (null));

/**
 * The text of a day alone: the short month and the day, and the year only for a day of another year than today.
 * Examples: "Sep 28", "Dec 30, 2025". See `dayText` in `Format.js`.
 * @returns {(day: Day) => string}
 */
export function useDayText() {
  const today = useContext(TodayContext);
  return (day) => (today == null ? shortDay(day) : dayText(day, today));
}
