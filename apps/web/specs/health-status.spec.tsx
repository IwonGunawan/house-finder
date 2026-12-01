import React from 'react';
import { render, screen } from '@testing-library/react';
import { HealthStatus } from '../src/app/health-status';

function mockFetch(impl: () => Promise<unknown>) {
  global.fetch = jest.fn(impl) as jest.Mock;
}

function jsonResponse(body: unknown, ok = true) {
  return Promise.resolve({ ok, json: () => Promise.resolve(body) });
}

const timestamp = '2026-12-01T00:00:00.000Z';

describe('HealthStatus', () => {
  it('shows the API as up when health is ok', async () => {
    mockFetch(() => jsonResponse({ status: 'ok', database: 'up', timestamp }));

    render(<HealthStatus />);

    expect(await screen.findByText('API and database are up')).toBeTruthy();
  });

  it('shows a database error when the API answers 503', async () => {
    mockFetch(() =>
      jsonResponse({ status: 'error', database: 'down', timestamp }, false),
    );

    render(<HealthStatus />);

    expect(await screen.findByText('Database is down')).toBeTruthy();
  });

  it('shows an error when the payload does not match the schema', async () => {
    mockFetch(() => jsonResponse({ hello: 'world' }));

    render(<HealthStatus />);

    expect(await screen.findByText('Unexpected API response')).toBeTruthy();
  });

  it('shows an error when the API is unreachable', async () => {
    mockFetch(() => Promise.reject(new TypeError('fetch failed')));

    render(<HealthStatus />);

    expect(await screen.findByText('API is unreachable')).toBeTruthy();
  });
});
