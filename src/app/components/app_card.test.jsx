import { cleanup, render, screen } from '@testing-library/preact';
import { afterEach, expect, test } from 'vitest';
import { AppCard } from './app_card.jsx';

afterEach(cleanup);

test('a card shows its content, with the classes of the caller', () => {
  render(
    <>
      <AppCard>Plain</AppCard>
      <AppCard class="wide">Wide</AppCard>
    </>,
  );
  expect(screen.getByText('Plain').className).toBe('app-card');
  expect(screen.getByText('Wide').className).toBe('app-card wide');
});
