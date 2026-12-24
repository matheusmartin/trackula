import { cleanup, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { AppIconButton } from './app_icon_button.jsx';

afterEach(cleanup);

describe('AppIconButton', () => {
  test('the title is the name and the tooltip, and a click runs onClick', () => {
    const onClick = vi.fn();
    render(<AppIconButton icon="refresh" title="Reload" onClick={onClick} />);
    const button = screen.getByRole('button', { name: 'Reload' });
    expect(button.title).toBe('Reload');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  test('a disabled button does nothing', () => {
    const onClick = vi.fn();
    render(
      <AppIconButton
        icon="refresh"
        title="Reload"
        onClick={onClick}
        enabled={false}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  test('other properties go to the button', () => {
    render(
      <AppIconButton
        icon="more_vert"
        title="More"
        onClick={() => {}}
        small
        aria-expanded
      />,
    );
    const button = screen.getByRole('button', { name: 'More', expanded: true });
    expect(button.className).toBe('app-icon-button app-icon-button-small');
  });
});
