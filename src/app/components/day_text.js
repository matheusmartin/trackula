import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import { dayText, shortDay } from '../../model/format.js';

/** @import { Day } from '../../model/day.js' */

/**
 * Today, for the text of a day alone. The App gives it to the main page. Null
 * outside the main page, for example in a test of one component: then a day has
 * no year.
 */
export const TodayContext = createContext(/** @type {Day | null} */ (null));

/**
 * The text of a day alone: the short month and the day, and the year only for a
 * day of another year than today. Examples: "28 Sep", "30 Dec 2025". See
 * `dayText` in `format.js`.
 * @returns {(day: Day) => string}
 */
export function useDayText() {
  const today = useContext(TodayContext);
  return (day) => (today == null ? shortDay(day) : dayText(day, today));
}
