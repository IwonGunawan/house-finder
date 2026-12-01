import React from 'react';
import { render, screen } from '@testing-library/react';
import Page from '../src/app/page';

describe('Page', () => {
  beforeEach(() => {
    global.fetch = jest.fn(() => new Promise(() => undefined)) as jest.Mock;
  });

  it('renders the app title', () => {
    render(<Page />);

    expect(
      screen.getByRole('heading', { name: 'Personal House Finder' }),
    ).toBeTruthy();
  });
});
