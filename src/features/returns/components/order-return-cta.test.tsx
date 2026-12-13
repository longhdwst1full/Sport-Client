// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OrderReturnCta } from './order-return-cta';

vi.mock('@/generated/api/returns/returns', () => ({
  useGetAccountReturnEligibility: () => ({ data: undefined }),
}));

describe('OrderReturnCta (guest)', () => {
  afterEach(cleanup);

  it('shows the hotline guidance for a returnable guest order', () => {
    render(<OrderReturnCta orderNo="DH-1" authenticated={false} />);

    expect(screen.getByText('DH-1')).toBeTruthy();
    const call = screen.getByRole('link', { name: /Gọi/ });
    expect(call.getAttribute('href')).toMatch(/^tel:\d+$/);
  });

  it('renders nothing for a guest order that cannot be returned yet', () => {
    const { container } = render(<OrderReturnCta orderNo="DH-1" authenticated={false} returnable={false} />);

    expect(container.firstChild).toBeNull();
  });
});
