import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import PaymentHistory from './PaymentHistory';
import { paymentAPI } from '../services/paymentService';

jest.mock('../components/Navbar', () => () => <nav />);
jest.mock('../contexts/AuthContext', () => {
  const refreshUser = jest.fn();
  return { useAuth: () => ({ refreshUser }) };
});
jest.mock('../services/paymentService', () => ({
  paymentAPI: {
    getAll: jest.fn(),
    getStats: jest.fn(),
    getMpesaStatus: jest.fn(),
    create: jest.fn(),
    queryMpesa: jest.fn(),
  },
}));

beforeEach(() => {
  paymentAPI.getAll.mockResolvedValue({ data: { payments: [] } });
  paymentAPI.getStats.mockResolvedValue({ data: { stats: {} } });
  paymentAPI.getMpesaStatus.mockResolvedValue({
    data: { mpesa: { configured: true, environment: 'sandbox' } },
  });
  paymentAPI.create.mockResolvedValue({
    data: {
      payment_instructions: {
        amount: 1000,
        phone_number: '254712345678',
        account_reference: 'AFRIADS-123',
        checkout_request_id: 'checkout-123',
        customer_message: 'Check your phone.',
      },
    },
  });
});

test('blocks invalid Kenyan M-Pesa numbers before creating a payment', async () => {
  render(<PaymentHistory />);

  fireEvent.change(screen.getByLabelText('Amount in Kenyan shillings'), {
    target: { value: '1000' },
  });
  fireEvent.change(screen.getByLabelText('M-Pesa phone number'), {
    target: { value: '12345' },
  });
  fireEvent.click(screen.getByRole('button', { name: /Add funds/ }));

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Enter a valid Kenyan M-Pesa phone number'
  );
  expect(paymentAPI.create).not.toHaveBeenCalled();
});

test('submits a valid local M-Pesa number', async () => {
  render(<PaymentHistory />);

  fireEvent.change(screen.getByLabelText('Amount in Kenyan shillings'), {
    target: { value: '1000' },
  });
  fireEvent.change(screen.getByLabelText('M-Pesa phone number'), {
    target: { value: '0712 345 678' },
  });
  fireEvent.click(screen.getByRole('button', { name: /Add funds/ }));

  await waitFor(() => {
    expect(paymentAPI.create).toHaveBeenCalledWith({
      amount: 1000,
      currency: 'KES',
      payment_method: 'mpesa',
      phone_number: '0712 345 678',
      description: 'Advertiser wallet top up',
    });
  });
});
