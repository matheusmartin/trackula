import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { CheckMetric, NumberGoal, NumberMetric } from '../../model/metric.js';
import {
  GoalDirection,
  MetricDraft,
  MetricKind,
} from '../../model/metric_draft.js';
import { pickEmoji } from '../testing/pick_emoji.js';
import { FormSetup, MetricForm } from './metric_form.jsx';

/** @import { Metric } from '../../model/metric.js' */

afterEach(cleanup);

/** @type {Metric[]} */
let saved = [];
let deletes = 0;
let closes = 0;

beforeEach(() => {
  saved = [];
  deletes = 0;
  closes = 0;
});

const weight = new MetricDraft({
  name: 'Weight',
  icon: 'monitor_weight',
  kind: MetricKind.NUMBER,
  unit: 'kg',
  step: '0.1',
  direction: GoalDirection.BETWEEN,
  target: '75',
  highest: '80',
});

/**
 * Shows the form of `setup`.
 * @param {FormSetup} setup
 * @param {Set<string>} [takenIds]
 */
function showForm(setup, takenIds = new Set()) {
  render(
    <MetricForm
      setup={setup}
      takenIds={takenIds}
      groups={['Health', 'Hygiene']}
      busy={false}
      error={null}
      onSave={(metric) => saved.push(metric)}
      onDelete={() => deletes++}
      onClose={() => closes++}
    />,
  );
}

/**
 * The text field with the label `label`.
 * @param {string} label
 * @returns {HTMLInputElement}
 */
function field(label) {
  return /** @type {HTMLInputElement} */ (
    screen.getByRole('textbox', { name: label })
  );
}

/**
 * Types `value` in the text field with the label `label`, in place of its text.
 * @param {string} label
 * @param {string} value
 */
function type(label, value) {
  fireEvent.input(field(label), { target: { value } });
}

/**
 * Clicks the button with the name `name`.
 * @param {string} name
 */
function click(name) {
  fireEvent.click(screen.getByRole('button', { name }));
}

describe('MetricForm', () => {
  test('a new metric gets an id from its name that is not taken, and the form does not show it', async () => {
    showForm(
      new FormSetup({ title: 'Add metric', initial: new MetricDraft() }),
      new Set(['read']),
    );
    type('Name', 'Read');
    await pickEmoji('books');
    expect(screen.queryByText(/read_2/)).toBeNull();
    click('Save');
    expect(saved).toEqual([
      new CheckMetric({ id: 'read_2', name: 'Read', icon: '📚' }),
    ]);
  });

  test('an emoji of the picker becomes the icon, and the form has no icon field', async () => {
    showForm(
      new FormSetup({ title: 'Edit metric', initial: weight, id: 'weight' }),
    );
    expect(screen.queryByRole('textbox', { name: 'Icon' })).toBeNull();
    await pickEmoji('balance scale');
    click('Save');
    expect(saved.map((m) => m.icon)).toEqual(['⚖️']);
  });

  test('the form shows the goal as in the sheet and the points of the goal', () => {
    showForm(
      new FormSetup({ title: 'Edit metric', initial: weight, id: 'weight' }),
    );
    expect(screen.getByText('In the sheet: between 75 and 80')).toBeTruthy();
    const terms = screen.getAllByRole('term').map((term) => term.textContent);
    const points = screen
      .getAllByRole('definition')
      .map((definition) => definition.textContent);
    expect(terms).toEqual([
      '75 kg to 80 kg',
      '82.5 kg after 85 kgnearer to the range',
      '85 kg after 82.5 kg',
      'Out of the range with no value before',
    ]);
    expect(points).toEqual(['1 point', '1 point', '0 points', '0 points']);
    expect(screen.queryByRole('img')).toBeNull();

    click('Count');
    expect(screen.getByText('In the sheet: between 75 and 80')).toBeTruthy();
    click('At most');
    expect(screen.getByText('In the sheet: at most 75')).toBeTruthy();
    expect(screen.queryByRole('textbox', { name: 'Highest' })).toBeNull();
  });

  test('between asks for a highest value above the lowest', () => {
    showForm(
      new FormSetup({ title: 'Edit metric', initial: weight, id: 'weight' }),
    );
    type('Highest', '70');
    expect(screen.queryByText(/In the sheet/)).toBeNull();
    click('Save');
    expect(screen.getByText('Enter a number above the lowest.')).toBeTruthy();
    expect(screen.getByText('Correct this field: Highest.')).toBeTruthy();
    expect(saved).toEqual([]);
  });

  test('a number metric must have a goal', () => {
    showForm(
      new FormSetup({
        title: 'Add metric',
        initial: new MetricDraft({
          name: 'Steps',
          icon: 'footprint',
          kind: MetricKind.COUNT,
        }),
      }),
    );
    expect(screen.getByRole('button', { name: 'At least' })).toBeTruthy();
    expect(screen.queryByText('No goal')).toBeNull();
    click('Save');
    expect(screen.getByText('Enter a number.')).toBeTruthy();
    expect(saved).toEqual([]);
  });

  test('a text next to Save names the fields with errors', async () => {
    showForm(
      new FormSetup({
        title: 'Add metric',
        initial: new MetricDraft({ kind: MetricKind.COUNT }),
      }),
    );
    click('Save');
    expect(
      screen.getByText('Correct these fields: Name, Icon, Target.'),
    ).toBeTruthy();

    type('Name', 'Steps');
    await pickEmoji('footprints');
    expect(screen.getByText('Correct this field: Target.')).toBeTruthy();
  });

  test('close and cancel close a form without changes at once', () => {
    showForm(
      new FormSetup({ title: 'Edit metric', initial: weight, id: 'weight' }),
    );
    click('Close without saving');
    click('Cancel');
    expect(screen.queryByText('Discard changes?')).toBeNull();
    expect(closes).toBe(2);
  });

  test('close and cancel ask before they discard changes', () => {
    showForm(
      new FormSetup({ title: 'Edit metric', initial: weight, id: 'weight' }),
    );
    type('Name', 'Mass');

    click('Close without saving');
    expect(
      screen.getByRole('dialog', { name: 'Discard changes?' }),
    ).toBeTruthy();
    click('Keep editing');
    expect(closes).toBe(0);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(field('Name').value).toBe('Mass');

    click('Cancel');
    click('Discard');
    expect(closes).toBe(1);
  });

  test('the group has its own panel, after the name and the icon', () => {
    showForm(
      new FormSetup({ title: 'Edit metric', initial: weight, id: 'weight' }),
    );
    const titles = () =>
      screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(titles()).toEqual([
      'Name and icon',
      'Group',
      'Kind and unit',
      'Goal',
    ]);
    expect(field('Group').getAttribute('enterkeyhint')).toBe('next');
    click('Check');
    expect(titles()).toEqual(['Name and icon', 'Group', 'Kind', 'Goal']);
    // A check metric has no other field after the group.
    expect(field('Group').getAttribute('enterkeyhint')).toBe('done');
  });

  test('a group chip sets the group, and Save gives the metric', () => {
    showForm(
      new FormSetup({ title: 'Edit metric', initial: weight, id: 'weight' }),
    );
    click('Health');
    click('Save');
    expect(saved).toEqual([
      new NumberMetric({
        id: 'weight',
        name: 'Weight',
        icon: 'monitor_weight',
        unit: 'kg',
        step: 0.1,
        goal: new NumberGoal({ atLeast: 75, atMost: 80 }),
        group: 'Health',
      }),
    ]);
  });

  test('a check metric with values can only stay check', () => {
    showForm(
      new FormSetup({
        title: 'Edit metric',
        initial: new MetricDraft({ name: 'Read', icon: 'menu_book' }),
        id: 'read',
        valueKind: MetricKind.CHECK,
      }),
    );
    const kinds = within(screen.getByRole('group', { name: 'Kind' }));
    expect(
      /** @type {HTMLButtonElement} */ (
        kinds.getByRole('button', { name: 'Check' })
      ).disabled,
    ).toBe(false);
    expect(
      /** @type {HTMLButtonElement} */ (
        kinds.getByRole('button', { name: 'Number' })
      ).disabled,
    ).toBe(true);
    expect(
      /** @type {HTMLButtonElement} */ (
        kinds.getByRole('button', { name: 'Count' })
      ).disabled,
    ).toBe(true);
  });

  test('delete asks first', () => {
    showForm(
      new FormSetup({
        title: 'Edit metric',
        initial: weight,
        id: 'weight',
        deleteQuestion: 'Delete "Weight"?',
      }),
    );
    click('Delete metric');
    const dialog = screen.getByRole('dialog', { name: 'Delete metric?' });
    expect(within(dialog).getByText('Delete "Weight"?')).toBeTruthy();
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Delete metric' }),
    );
    expect(deletes).toBe(1);
    expect(
      screen.getByRole('button', { name: 'Close without saving' }),
    ).toBeTruthy();
  });

  test('the form starts at the top of the page', () => {
    window.scrollTo(0, 500);
    showForm(
      new FormSetup({ title: 'Edit metric', initial: weight, id: 'weight' }),
    );
    expect(window.scrollY).toBe(0);
  });

  test('the number fields show the number keyboard, and Enter goes to the next field', () => {
    showForm(
      new FormSetup({ title: 'Edit metric', initial: weight, id: 'weight' }),
    );
    expect(field('Name').inputMode).toBe('text');
    expect(field('Step').inputMode).toBe('decimal');
    expect(field('Lowest').inputMode).toBe('decimal');
    expect(field('Highest').inputMode).toBe('decimal');

    field('Lowest').focus();
    fireEvent.keyDown(field('Lowest'), { key: 'Enter' });
    expect(document.activeElement).toBe(field('Highest'));
    expect(field('Highest').getAttribute('enterkeyhint')).toBe('done');

    field('Group').focus();
    fireEvent.keyDown(field('Group'), { key: 'Enter' });
    expect(document.activeElement).toBe(field('Unit'));
    click('At least');
    expect(field('Target').inputMode).toBe('decimal');
  });
});
