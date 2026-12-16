import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import CreateCampaign from './CreateCampaign';
import { campaignAPI } from '../services/api';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}), { virtual: true });

jest.mock('../components/Navbar', () => () => <nav />);
jest.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { balance: 100000 } }),
}));
jest.mock('../services/api', () => ({
  campaignAPI: { create: jest.fn() },
}));

beforeEach(() => {
  campaignAPI.create.mockResolvedValue({ data: { success: true } });
});

test('submits the selected campaign plan with the campaign details', async () => {
  render(<CreateCampaign />);

  fireEvent.change(screen.getByLabelText('Campaign Name'), {
    target: { value: 'Plan persistence test' },
  });
  fireEvent.change(screen.getByLabelText('Objective'), {
    target: { value: 'traffic' },
  });
  fireEvent.change(screen.getByLabelText('Primary Market'), {
    target: { value: 'Uganda' },
  });
  fireEvent.click(screen.getByRole('button', { name: /Native Ads/ }));
  fireEvent.click(screen.getByLabelText(/Brand-safe supply/));
  fireEvent.change(screen.getByLabelText('Reporting Cadence'), {
    target: { value: 'weekly' },
  });
  fireEvent.change(screen.getByLabelText('Total Budget (KES)'), {
    target: { value: '50000' },
  });
  fireEvent.change(screen.getByLabelText('Bid Amount (KES)'), {
    target: { value: '250' },
  });

  fireEvent.click(screen.getByRole('button', { name: 'Create campaign' }));

  await waitFor(() => expect(campaignAPI.create).toHaveBeenCalledWith({
    name: 'Plan persistence test',
    total_budget: '50000',
    daily_budget: '',
    bid_type: 'cpm',
    bid_amount: '250',
    start_date: '',
    end_date: '',
    campaign_plan: {
      objective: 'traffic',
      market: 'Uganda',
      channels: ['display', 'native'],
      brandSafety: false,
      reportingCadence: 'weekly',
    },
  }));
});