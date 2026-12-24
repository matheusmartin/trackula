import { cleanup, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { FakePlatform } from '../testing/fake_platform.js';
import { SetupPage } from './setup_page.jsx';

/** @import { FakeSession } from '../testing/fake_platform.js' */

afterEach(cleanup);

/**
 * Renders the page and clicks its button.
 * @param {FakeSession} session
 * @returns {ReturnType<typeof vi.fn>} The `onConnected` of the page.
 */
function choose(session) {
  const onConnected = vi.fn();
  render(<SetupPage session={session} onConnected={onConnected} />);
  fireEvent.click(screen.getByRole('button', { name: 'Choose sheet' }));
  return onConnected;
}

describe('SetupPage', () => {
  test('the app prepares the sheet that the user picks, then connects it', async () => {
    const { session } = new FakePlatform();
    const onConnected = choose(session);
    await vi.waitFor(() => expect(onConnected).toHaveBeenCalledWith('sheet-1'));
    expect(session.prepared).toEqual(['sheet-1']);
  });

  test('a closed Picker changes nothing', async () => {
    const { session } = new FakePlatform();
    session.pickSpreadsheet = async () => null;
    const onConnected = choose(session);
    await vi.waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(onConnected).not.toHaveBeenCalled();
    expect(session.prepared).toEqual([]);
  });

  test('an error of the sheet shows', async () => {
    const { session } = new FakePlatform();
    session.prepare = async () => {
      throw new Error('No network.');
    };
    const onConnected = choose(session);
    await vi.waitFor(() =>
      expect(document.querySelector('.notice')).toBeTruthy(),
    );
    expect(onConnected).not.toHaveBeenCalled();
  });
});
