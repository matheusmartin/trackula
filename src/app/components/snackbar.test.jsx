import { cleanup, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, test } from 'vitest';
import { Snackbar } from './snackbar.jsx';

afterEach(cleanup);

describe('Snackbar', () => {
  test('is a status with its text, and its button calls the action', () => {
    let undos = 0;
    render(
      <Snackbar
        text="Water: 3 glasses on 3 Oct."
        action="Undo"
        onAction={() => undos++}
      />,
    );
    expect(screen.getByRole('status').textContent).toContain(
      'Water: 3 glasses on 3 Oct.',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));

    expect(undos).toBe(1);
  });
});
