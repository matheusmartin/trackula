import { useLayoutEffect, useState } from 'preact/hooks';
import { goalText } from '../../model/MetricCells.js';
import { DraftField, GoalDirection, MetricKind, canChangeKind, goalExamples } from '../../model/MetricDraft.js';
import { newMetricId } from '../../model/MetricId.js';
import { useLeaveGuard } from '../Navigation.js';
import { AppCard } from '../components/AppCard.jsx';
import { AppIconButton } from '../components/AppIconButton.jsx';
import { Button } from '../components/Button.jsx';
import { ConfirmDialog } from '../components/Dialog.jsx';
import { EmojiPicker } from '../components/EmojiPicker.jsx';
import { FilterChip, groupLabel } from '../components/GroupChips.jsx';
import { MetricIcon } from '../components/MetricIcon.jsx';
import { Notice, NoticeKind } from '../components/Notice.jsx';
import { TextField } from '../components/TextField.jsx';
import './MetricForm.css';

/** @import { ComponentChildren, JSX } from 'preact' */
/** @import { Metric, NumberGoal } from '../../model/Metric.js' */
/** @import { MetricDraft } from '../../model/MetricDraft.js' */

/**
 * The fields of a {@link FormSetup}.
 * @typedef {object} FormSetupFields
 * @property {string} title
 * @property {MetricDraft} initial
 * @property {string | null} [id] Null by default.
 * @property {MetricKind | null} [valueKind] Null by default.
 * @property {string | null} [note] Null by default.
 * @property {string | null} [deleteQuestion] Null by default.
 * @property {string} [deleteLabel] "Delete metric" by default.
 */

/** What the metrics form shows. */
export class FormSetup {
  /** @param {FormSetupFields} fields */
  constructor({ title, initial, id = null, valueKind = null, note = null, deleteQuestion = null, deleteLabel }) {
    /** The title of the form. Example: "Edit metric". */
    this.title = title;
    /** The values of the form when it opens. */
    this.initial = initial;
    /** The id of the metric. Null for a new metric: the app makes the id from the name, see `newMetricId`. */
    this.id = id;
    /**
     * The kind of the values in the `Log` column of the metric. Null if the column has no values. The kind cannot
     * change between `check` and the other kinds, see `canChangeKind`.
     */
    this.valueKind = valueKind;
    /** A text above the fields, for example the problem of an invalid row. Null: no text. */
    this.note = note;
    /** The question of the delete dialog. Null: the form has no delete button. */
    this.deleteQuestion = deleteQuestion;
    /** The text of the delete button. */
    this.deleteLabel = deleteLabel ?? 'Delete metric';
    Object.freeze(this);
  }
}

/**
 * The form of one metric, on its own page: the name and the icon, the kind, the unit, the step, the group and the goal.
 * Save checks the values (see `MetricDraft.check`) and calls `onSave` with the metric. The errors show below the fields
 * after the first Save, and a text above the Save button names the fields with errors. Wide screens: the form is at
 * most `FORM_WIDTH` wide and centered.
 *
 * The buttons at the end: Save, Cancel, then Delete, apart from the others. Close and Cancel ask before they discard a
 * changed form. The Back button of the browser, and a move to another screen, ask too. After a save, a delete or a
 * discard, `onClose` must close the form without the question. The form starts at the top of the page.
 * @param {object} props
 * @param {FormSetup} props.setup
 * @param {Set<string>} props.takenIds The ids that a new metric must not get. See `newMetricId`.
 * @param {string[]} props.groups The groups of the other metrics. A click on a group chip sets the group.
 * @param {boolean} props.busy True while data loads or saves. Save and Delete are disabled.
 * @param {string | null} props.error The error of the last write, or null.
 * @param {(metric: Metric) => void} props.onSave
 * @param {() => void} props.onDelete Deletes the metric or the row, after the user confirms the
 *   `setup.deleteQuestion`.
 * @param {() => void} props.onClose Closes the form without a save.
 * @returns {JSX.Element}
 */
export function MetricForm({ setup, takenIds, groups, busy, error, onSave, onDelete, onClose }) {
  const [draft, setDraft] = useState(setup.initial);
  // True after the first Save: then each field shows its error, and the errors follow each change.
  const [tried, setTried] = useState(false);
  const [confirmsDelete, setConfirmsDelete] = useState(false);
  const [confirmsDiscard, setConfirmsDiscard] = useState(false);
  const id = setup.id ?? newMetricId(draft.name, takenIds);
  /** @type {Map<DraftField, string>} */
  const errors = tried ? draft.check(id).errors : new Map();

  /** Closes the form. A changed form asks first. */
  function close() {
    if (draft.equals(setup.initial)) onClose();
    else setConfirmsDiscard(true);
  }

  // The Back button of the browser, and the other screens, ask before they discard a changed form, as Close does.
  useLeaveGuard(() => {
    if (draft.equals(setup.initial)) return false;
    setConfirmsDiscard(true);
    return true;
  });
  // The form takes the place of the list: it starts at the top, also when the list was scrolled.
  useLayoutEffect(() => window.scrollTo(0, 0), []);

  function save() {
    setTried(true);
    const metric = draft.check(id).metric;
    if (metric != null) onSave(metric);
  }

  return (
    <div class="metric-form" data-text-fields>
      <div class="metric-form-title-row">
        <AppIconButton icon="close" title="Close without saving" onClick={close} />
        <h2 class="metric-form-title headline-small">{setup.title}</h2>
      </div>
      {setup.note != null && <Notice text={setup.note} kind={NoticeKind.ERROR} />}

      <NameAndIcon draft={draft} errors={errors} onChange={setDraft} />
      <Group draft={draft} groups={groups} onChange={setDraft} />
      <KindAndUnit draft={draft} errors={errors} valueKind={setup.valueKind} onChange={setDraft} />
      <Goal draft={draft} errors={errors} onChange={setDraft} />

      {/* The fields with errors can be out of view: this text is next to the Save button. */}
      {errors.size > 0 && <Notice text={errorSummary(errors, draft.direction)} kind={NoticeKind.ERROR} />}
      {error != null && <Notice text={error} kind={NoticeKind.ERROR} />}
      <Button variant="main" text={busy ? 'Saving…' : 'Save'} onClick={save} enabled={!busy} class="fill-width" />
      <Button text="Cancel" size="large" onClick={close} class="fill-width" />
      {/* Delete is the last button, after a line: not next to Save. */}
      {setup.deleteQuestion != null && (
        <>
          <hr class="metric-form-line" />
          <Button
            variant="outlined"
            tone="error"
            icon="delete"
            text={setup.deleteLabel}
            enabled={!busy}
            onClick={() => setConfirmsDelete(true)}
          />
        </>
      )}

      {confirmsDelete && setup.deleteQuestion != null && (
        <ConfirmDialog
          title={`${setup.deleteLabel}?`}
          text={setup.deleteQuestion}
          confirm={setup.deleteLabel}
          dismiss="Cancel"
          onConfirm={() => {
            setConfirmsDelete(false);
            onDelete();
          }}
          onDismiss={() => setConfirmsDelete(false)}
        />
      )}
      {confirmsDiscard && (
        <ConfirmDialog
          title="Discard changes?"
          text="The changes in this form are not saved."
          confirm="Discard"
          dismiss="Keep editing"
          onConfirm={() => {
            setConfirmsDiscard(false);
            onClose();
          }}
          onDismiss={() => setConfirmsDiscard(false)}
        />
      )}
    </div>
  );
}

/**
 * The names of the form fields, in the order of the form. The target field of the direction between is "Lowest".
 * @param {GoalDirection} direction
 * @returns {Map<DraftField, string>}
 */
function fieldNames(direction) {
  return new Map([
    [DraftField.NAME, 'Name'],
    [DraftField.ICON, 'Icon'],
    [DraftField.STEP, 'Step'],
    [DraftField.TARGET, direction === GoalDirection.BETWEEN ? 'Lowest' : 'Target'],
    [DraftField.HIGHEST, 'Highest'],
  ]);
}

/**
 * The error summary of the fields of `errors`, in the order of the form. Example: "Correct these fields: Name,
 * Target."
 * @param {Map<DraftField, string>} errors
 * @param {GoalDirection} direction The goal direction of the form. It gives the name of the target field.
 * @returns {string}
 */
function errorSummary(errors, direction) {
  const names = [...fieldNames(direction)].filter(([field]) => errors.has(field)).map(([, name]) => name);
  return names.length === 1 ? `Correct this field: ${names[0]}.` : `Correct these fields: ${names.join(', ')}.`;
}

/**
 * The name and the icon. The icon shows once: here. An icon from the sheet, for example a Material Symbol, stays until
 * a pick.
 * @param {object} props
 * @param {MetricDraft} props.draft
 * @param {Map<DraftField, string>} props.errors
 * @param {(draft: MetricDraft) => void} props.onChange
 * @returns {JSX.Element}
 */
function NameAndIcon({ draft, errors, onChange }) {
  const iconError = errors.get(DraftField.ICON) ?? null;
  return (
    <Section title="Name and icon">
      <TextField
        label="Name"
        value={draft.name}
        error={errors.get(DraftField.NAME) ?? null}
        onChange={(name) => onChange(draft.copy({ name }))}
      />
      <div class="metric-form-icon-row">
        <MetricIcon icon={draft.icon.trim()} large />
        <p
          class={
            iconError != null
              ? 'metric-form-icon-text metric-form-error body-medium'
              : 'metric-form-icon-text body-medium'
          }
        >
          {iconError ?? 'Pick an emoji for the icon.'}
        </p>
      </div>
      <EmojiPicker selected={draft.icon.trim()} onPick={(icon) => onChange(draft.copy({ icon }))} />
    </Section>
  );
}

/**
 * The group: a chip for each group of the other metrics, and a field for a new group. For a check metric, the group
 * field is the last field of the form: its kind and its goal have no fields.
 * @param {object} props
 * @param {MetricDraft} props.draft
 * @param {string[]} props.groups
 * @param {(draft: MetricDraft) => void} props.onChange
 * @returns {JSX.Element}
 */
function Group({ draft, groups, onChange }) {
  return (
    <Section title="Group">
      {groups.length > 0 && (
        <Choices label="Groups">
          {groups.map((group) => (
            <FilterChip
              key={group}
              label={groupLabel(group)}
              selected={draft.group.trim() === group}
              onClick={() => onChange(draft.copy({ group }))}
            />
          ))}
        </Choices>
      )}
      <TextField
        label="Group"
        value={draft.group}
        isLast={draft.kind === MetricKind.CHECK}
        onChange={(group) => onChange(draft.copy({ group }))}
      />
      <Help text="Optional. The group chips of Today, Days and Score show the metrics of one group." />
    </Section>
  );
}

/** The help text of each kind. */
const kindHelp = new Map([
  [MetricKind.CHECK, 'Check: a tap writes x on the day. A second tap clears it.'],
  [MetricKind.NUMBER, 'Number: a value with a ruler, for example a weight. The chart shows a line.'],
  [MetricKind.COUNT, 'Count: a tap adds the step. A right-click or a double-tap subtracts it. The chart shows bars.'],
]);

/**
 * The kind, the unit and the step. A check metric has no unit and no step.
 * @param {object} props
 * @param {MetricDraft} props.draft
 * @param {Map<DraftField, string>} props.errors
 * @param {MetricKind | null} props.valueKind
 * @param {(draft: MetricDraft) => void} props.onChange
 * @returns {JSX.Element}
 */
function KindAndUnit({ draft, errors, valueKind, onChange }) {
  const isCheck = draft.kind === MetricKind.CHECK;
  return (
    <Section title={isCheck ? 'Kind' : 'Kind and unit'}>
      <Choices label="Kind">
        {MetricKind.entries.map((kind) => (
          <FilterChip
            key={kind.name}
            label={kind.label}
            selected={draft.kind === kind}
            enabled={valueKind == null || canChangeKind(valueKind, kind, true)}
            onClick={() => onChange(draft.copy({ kind }))}
          />
        ))}
      </Choices>
      <Help text={kindHelp.get(draft.kind) ?? ''} />
      {valueKind != null && (
        <Help text="This metric has values, so it cannot change between check and the other kinds." />
      )}
      {!isCheck && (
        <div class="metric-form-pair metric-form-pair-unit">
          <TextField label="Unit" value={draft.unit} onChange={(unit) => onChange(draft.copy({ unit }))} />
          <TextField
            label="Step"
            value={draft.step}
            error={errors.get(DraftField.STEP) ?? null}
            isNumber
            onChange={(step) => onChange(draft.copy({ step }))}
          />
        </div>
      )}
    </Section>
  );
}

/** The help text of each goal direction. */
const directionHelp = new Map([
  [GoalDirection.AT_LEAST, 'A value below the target gives a part of 1 point. Example: half the target gives 0.5.'],
  [GoalDirection.AT_MOST, 'A value above the target gives 0 points.'],
  [
    GoalDirection.BETWEEN,
    'A value out of the range gives 1 point if it is nearer to the range than the value before it. Else it gives 0.',
  ],
]);

/**
 * The goal: yes or no for a check metric. For the other kinds: the direction, its numbers and the points of the goal.
 * The direction between has 2 numbers: the lowest and the highest.
 * @param {object} props
 * @param {MetricDraft} props.draft
 * @param {Map<DraftField, string>} props.errors
 * @param {(draft: MetricDraft) => void} props.onChange
 * @returns {JSX.Element}
 */
function Goal({ draft, errors, onChange }) {
  const preview = draft.previewGoal();
  const isBetween = draft.direction === GoalDirection.BETWEEN;
  return (
    <Section title="Goal">
      {draft.kind === MetricKind.CHECK ? (
        <>
          <Choices label="Goal">
            <FilterChip
              label="Goal yes: do it"
              selected={draft.goalIsYes}
              onClick={() => onChange(draft.copy({ goalIsYes: true }))}
            />
            <FilterChip
              label="Goal no: stop it"
              selected={!draft.goalIsYes}
              onClick={() => onChange(draft.copy({ goalIsYes: false }))}
            />
          </Choices>
          <Help text="Goal yes: a day with x gives 1 point. Goal no: a day without x gives 1 point." />
        </>
      ) : (
        <>
          <Choices label="Direction">
            {GoalDirection.entries.map((direction) => (
              <FilterChip
                key={direction.name}
                label={direction.label}
                selected={draft.direction === direction}
                onClick={() => onChange(draft.copy({ direction }))}
              />
            ))}
          </Choices>
          {/* One number takes the first half of the row, as the lowest of between: it does not change its width. */}
          <div class="metric-form-pair">
            <TextField
              label={isBetween ? 'Lowest' : 'Target'}
              value={draft.target}
              error={errors.get(DraftField.TARGET) ?? null}
              isNumber
              isLast={!isBetween}
              onChange={(target) => onChange(draft.copy({ target }))}
            />
            {isBetween && (
              <TextField
                label="Highest"
                value={draft.highest}
                error={errors.get(DraftField.HIGHEST) ?? null}
                isNumber
                isLast
                onChange={(highest) => onChange(draft.copy({ highest }))}
              />
            )}
          </div>
          <Help text={directionHelp.get(draft.direction) ?? ''} />
          {preview != null && <GoalPreview goal={preview} unit={draft.unit.trim() || null} />}
        </>
      )}
      <Help text="A new goal also changes the score of past days." />
    </Section>
  );
}

/**
 * The goal text as in the sheet, a chart of the points of each value, and examples. See `goalExamples`.
 * @param {object} props
 * @param {NumberGoal} props.goal
 * @param {string | null} props.unit
 * @returns {JSX.Element}
 */
function GoalPreview({ goal, unit }) {
  const examples = goalExamples(goal, unit);
  return (
    <div class="metric-form-preview">
      <p class="body-medium">In the sheet: {goalText(goal)}</p>
      <PointsChart goal={goal} description={examples.join('. ')} />
      {examples.map((example) => (
        <p key={example} class="body-medium">
          • {example}
        </p>
      ))}
    </div>
  );
}

/** The width of the coordinates of {@link PointsChart}. The chart stretches them to its width. */
const CHART_WIDTH = 1000;

/** The height of {@link PointsChart}, in CSS pixels. */
const CHART_HEIGHT = 96;

/** The number of steps of the line of {@link PointsChart}. */
const SAMPLES = 120;

/**
 * A line of the points of each value, from 0 (bottom) to 1 (top), with a dashed line at each number of the goal. The
 * values go from a little before the lowest number to a little after the highest. For `at least` above 0, the lowest
 * number is 0: the value of 0 points. A goal with one such number shows the values around it. For `between`, the line
 * shows the points of a value with no value before it: 1 in the range, else 0.
 * @param {object} props
 * @param {NumberGoal} props.goal
 * @param {string} props.description The text for screen readers and the tooltip: the examples.
 * @returns {JSX.Element}
 */
function PointsChart({ goal, description }) {
  const marks = [goal.atLeast, goal.atMost].filter((v) => v !== null);
  const numbers = goal.atLeast !== null && goal.atLeast > 0 && !goal.isRange ? [0, ...marks] : marks;
  let low = Math.min(...numbers);
  let high = Math.max(...numbers);
  if (low === high) {
    const span = Math.max(Math.abs(low) / 2, 1);
    low -= span;
    high += span;
  } else {
    const pad = (high - low) / 4;
    low -= pad;
    high += pad;
  }
  /**
   * @param {number} value
   * @returns {number}
   */
  const x = (value) => ((value - low) / (high - low)) * CHART_WIDTH;
  /**
   * @param {number} points
   * @returns {number}
   */
  const y = (points) => (1 - points) * (CHART_HEIGHT - 8) + 4;
  const line = Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const value = low + ((high - low) * i) / SAMPLES;
    return `${i === 0 ? 'M' : 'L'}${x(value)} ${y(goal.points(value))}`;
  }).join(' ');
  return (
    <svg
      class="metric-form-chart"
      viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={description}
    >
      <title>{description}</title>
      <line class="metric-form-chart-grid" x1={0} y1={y(0)} x2={CHART_WIDTH} y2={y(0)} />
      <line class="metric-form-chart-grid metric-form-chart-dash" x1={0} y1={y(1)} x2={CHART_WIDTH} y2={y(1)} />
      {marks.map((mark) => (
        <line
          key={mark}
          class="metric-form-chart-grid metric-form-chart-dash"
          x1={x(mark)}
          y1={0}
          x2={x(mark)}
          y2={CHART_HEIGHT}
        />
      ))}
      <path class="metric-form-chart-line" d={line} />
    </svg>
  );
}

/**
 * A card with a `title` and its fields.
 * @param {object} props
 * @param {string} props.title
 * @param {ComponentChildren} props.children
 * @returns {JSX.Element}
 */
function Section({ title, children }) {
  return (
    <AppCard class="metric-form-section">
      <h3 class="metric-form-section-title title-medium">{title}</h3>
      {children}
    </AppCard>
  );
}

/**
 * A row of choice chips that wraps to more lines. `label` is the name of the group for screen readers.
 * @param {object} props
 * @param {string} props.label
 * @param {ComponentChildren} props.children
 * @returns {JSX.Element}
 */
function Choices({ label, children }) {
  return (
    <div class="metric-form-choices" role="group" aria-label={label}>
      {children}
    </div>
  );
}

/**
 * A short help text below a field.
 * @param {object} props
 * @param {string} props.text
 * @returns {JSX.Element}
 */
function Help({ text }) {
  return <p class="metric-form-help body-small">{text}</p>;
}
