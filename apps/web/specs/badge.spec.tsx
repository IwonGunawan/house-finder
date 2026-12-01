import React from 'react';
import { render, screen } from '@testing-library/react';
import { Badge } from '../src/components/ui/badge';

describe('Badge', () => {
  it('renders its content with the neutral tone by default', () => {
    render(<Badge>Idle</Badge>);

    expect(screen.getByText('Idle').getAttribute('data-tone')).toBe('neutral');
  });

  it('applies the requested tone', () => {
    render(<Badge tone="danger">Down</Badge>);

    expect(screen.getByText('Down').getAttribute('data-tone')).toBe('danger');
  });
});
