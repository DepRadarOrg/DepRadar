import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { BountyDetail } from './BountyDetail';
import * as contract from '../lib/contract';
import { NATIVE_XLM_SAC } from '../config';
import type { Bounty, Claim } from '../lib/types';

vi.mock('../lib/contract', () => ({
  getBounty: vi.fn(),
  listClaims: vi.fn(),
}));
vi.mock('../components/AdminReview', () => ({ AdminReview: () => null, TxLink: () => null }));
vi.mock('../components/CreatorCancel', () => ({ CreatorCancel: () => null }));
vi.mock('../components/SubmitClaim', () => ({ SubmitClaim: () => null }));
vi.mock('../components/ScannerDetection', () => ({ ScannerDetection: () => null }));

const mockedGetBounty = vi.mocked(contract.getBounty);
const mockedListClaims = vi.mocked(contract.listClaims);

const claims: Claim[] = [
  {
    id: 1,
    bountyId: 42,
    claimant: 'GABC123',
    proofRef: 'https://example.com/proof',
    submittedAt: 1_704_153_600,
    status: 'Pending',
  },
];

const bounty: Bounty = {
  id: 42,
  creator: 'GCREATOR',
  issueRef: 'npm:lodash typosquat',
  amount: 100_000_000n,
  token: NATIVE_XLM_SAC,
  status: 'Cancelled',
  createdAt: 1_704_067_200,
  deadline: 1_706_659_200,
  claimCount: claims.length,
  pendingClaims: claims.length,
};

function renderPage(id: string | number = 42) {
  return render(
    <MemoryRouter initialEntries={[`/bounties/${id}`]}>
      <Routes>
        <Route path="/bounties/:id" element={<BountyDetail />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('BountyDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.pushState({}, '', '/');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the loading skeleton while the bounty is pending', () => {
    mockedGetBounty.mockReturnValue(new Promise(() => {}));
    mockedListClaims.mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(document.querySelector('.skeleton-detail')).toBeInTheDocument();
  });

  it('renders the bounty-missing empty state when getBounty resolves null', async () => {
    mockedGetBounty.mockResolvedValue(null);
    mockedListClaims.mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText(/was not found/i)).toBeInTheDocument();
  });

  it('renders ErrorState when getBounty rejects', async () => {
    mockedGetBounty.mockRejectedValue(new Error('network down'));
    mockedListClaims.mockResolvedValue([]);

    renderPage();

    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });

  it('renders the bounty detail view and claims when data loads', async () => {
    mockedGetBounty.mockResolvedValue(bounty);
    mockedListClaims.mockResolvedValue(claims);

    renderPage();

    expect(await screen.findByText('lodash typosquat')).toBeInTheDocument();
    expect(screen.getByText('GABC123')).toBeInTheDocument();
  });

  it('copies the bounty URL to the clipboard and shows feedback', async () => {
    mockedGetBounty.mockResolvedValue(bounty);
    mockedListClaims.mockResolvedValue(claims);

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    window.history.pushState({}, '', '/DepRadar/');

    renderPage();

    const copyButton = await screen.findByRole('button', { name: /copy link/i });
    fireEvent.click(copyButton);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(
        `${window.location.origin}/DepRadar/#/bounty/42`,
      );
    });
    expect(await screen.findByText(/copied/i)).toBeInTheDocument();
  });
});