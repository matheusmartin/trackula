import { cleanup, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { FakePlatform } from '../testing/fake_platform.js';
import { SignInPage } from './sign_in_page.jsx';

afterEach(cleanup);

/**
 * Renders the page and clicks its button.
 * @param {FakePlatform} platform
 * @param {boolean} [expired]
 * @returns {ReturnType<typeof vi.fn>} The `onSignedIn` of the page.
 */
function signIn(platform, expired = false) {
  const onSignedIn = vi.fn();
  render(
    <SignInPage
      platform={platform}
      expired={expired}
      onSignedIn={onSignedIn}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Sign in with Google' }));
  return onSignedIn;
}

describe('SignInPage', () => {
  test('a sign-in lets the user select the account and gives the session', async () => {
    const platform = new FakePlatform();
    const onSignedIn = signIn(platform);
    expect(screen.getByRole('status').textContent).toBe(
      'Continue in the Google window.',
    );
    await vi.waitFor(() =>
      expect(onSignedIn).toHaveBeenCalledWith(platform.session),
    );
    expect(platform.signIns).toEqual([true]);
  });

  test('an expired session gives the reason and keeps the account', async () => {
    const platform = new FakePlatform();
    const onSignedIn = signIn(platform, true);
    expect(screen.getByText(/^Google access lasts 1 hour\./)).toBeTruthy();
    await vi.waitFor(() => expect(onSignedIn).toHaveBeenCalledOnce());
    expect(platform.signIns).toEqual([false]);
  });

  test('an error shows, and the user can try again', async () => {
    const platform = new FakePlatform();
    platform.signIn = async () => {
      throw new Error('No network.');
    };
    const onSignedIn = signIn(platform);
    expect(await screen.findByText(/^Sign-in failed: /)).toBeTruthy();
    expect(
      screen
        .getByRole('button', { name: 'Sign in with Google' })
        .hasAttribute('disabled'),
    ).toBe(false);
    expect(onSignedIn).not.toHaveBeenCalled();
  });
});
