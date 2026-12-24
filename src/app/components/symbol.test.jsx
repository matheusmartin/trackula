import { cleanup, render, screen } from '@testing-library/preact';
import { afterEach, expect, test } from 'vitest';
import { Symbol } from './symbol.jsx';

afterEach(cleanup);

test('an icon has a size and a class, and screen readers skip it', () => {
  render(<Symbol name="refresh" size={18} class="turn" />);
  const icon = screen.getByText('refresh');
  expect(icon.className).toBe('symbol turn');
  expect(icon.style.getPropertyValue('--symbol-size')).toBe('18px');
  expect(icon.getAttribute('aria-hidden')).toBe('true');
});
