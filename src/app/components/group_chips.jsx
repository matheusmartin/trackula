import { Symbol } from './symbol.jsx';
import './group_chips.css';

/** @import { JSX } from 'preact' */

/**
 * The label of a group chip: the group with a capital first letter. Example:
 * "habits" → "Habits".
 * @param {string} group
 * @returns {string}
 */
export function groupLabel(group) {
  return group.charAt(0).toUpperCase() + group.slice(1);
}

/**
 * The group filter: All, and one chip for each of `groups`, in one row that
 * scrolls sideways. The selected chip has a check mark.
 * @param {object} props
 * @param {string[]} props.groups
 * @param {string | null} props.selected The selected group. Null for All.
 * @param {(group: string | null) => void} props.onSelect Called with the group
 *     of the chip, or null for All.
 * @returns {JSX.Element}
 */
export function GroupChips({ groups, selected, onSelect }) {
  return (
    <div class="group-chips" role="group" aria-label="Groups">
      <FilterChip
        label="All"
        selected={selected == null}
        onClick={() => onSelect(null)}
      />
      {groups.map((g) => (
        <FilterChip
          key={g}
          label={groupLabel(g)}
          selected={g === selected}
          onClick={() => onSelect(g)}
        />
      ))}
    </div>
  );
}

/**
 * A filter chip of Material 3: the chips of the group filter, and the choices
 * of the metrics form.
 * @param {object} props
 * @param {string} props.label
 * @param {boolean} props.selected
 * @param {() => void} props.onClick
 * @param {boolean} [props.enabled] Default: true.
 * @param {string | null} [props.description] The name for screen readers and
 *     the tooltip, if the label is short. It contains the label. Example: "3M: 3
 *     months" for the label "3M". Default: null, the label.
 * @returns {JSX.Element}
 */
export function FilterChip({
  label,
  selected,
  onClick,
  enabled = true,
  description = null,
}) {
  return (
    <button
      type="button"
      class={
        selected
          ? 'group-chip group-chip-selected label-large'
          : 'group-chip label-large'
      }
      aria-pressed={selected}
      aria-label={description ?? undefined}
      title={description ?? undefined}
      disabled={!enabled}
      onClick={onClick}
    >
      {selected && <Symbol name="done" size={18} />}
      {label}
    </button>
  );
}
