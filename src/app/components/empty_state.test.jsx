import { cleanup, render, screen } from '@testing-library/preact';
import { afterEach, expect, test } from 'vitest';
import { EmptyState } from './empty_state.jsx';

afterEach(cleanup);

test('an empty state shows its title, its text and its action', () => {
  render(
    <EmptyState icon="add" title="No metrics" text="Add your first metric.">
      <button type="button">Add metric</button>
    </EmptyState>,
  );
  expect(screen.getByRole('heading', { name: 'No metrics' })).toBeTruthy();
  expect(screen.getByText('Add your first metric.')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Add metric' })).toBeTruthy();
});
