import { fireEvent, render, screen } from '@testing-library/react-native';

import { ReceiptViewer } from '@/components/feature/ReceiptViewer';
import type { Receipt } from '@/db/repositories/receipts';

const receipt: Receipt = {
  id: 'r1',
  transactionId: 't1',
  uri: 'file:///receipts/r1.jpg',
  mimeType: 'image/jpeg',
  ocrText: null,
  amount: null,
  merchant: null,
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
};

async function renderViewer(overrides: Partial<Parameters<typeof ReceiptViewer>[0]> = {}) {
  const onClose = jest.fn();
  const onDelete = jest.fn();
  const onExtracted = jest.fn();
  const onManualText = jest.fn();
  await render(
    <ReceiptViewer
      visible
      receipt={receipt}
      isPro={false}
      currency="USD"
      onClose={onClose}
      onDelete={onDelete}
      onExtracted={onExtracted}
      onManualText={onManualText}
      {...overrides}
    />,
  );
  return { onClose, onDelete, onExtracted, onManualText };
}

describe('ReceiptViewer', () => {
  it('renders the receipt image with close and delete actions', async () => {
    await renderViewer();
    expect(screen.getByLabelText('Receipt image')).toBeOnTheScreen();
    expect(screen.getByLabelText('Close receipt')).toBeOnTheScreen();
    expect(screen.getByLabelText('Delete receipt')).toBeOnTheScreen();
  });

  it('deletes the receipt', async () => {
    const { onDelete } = await renderViewer();
    fireEvent.press(screen.getByLabelText('Delete receipt'));
    expect(onDelete).toHaveBeenCalledWith(receipt);
  });

  it('shows an upgrade hint for non-pro users', async () => {
    await renderViewer();
    expect(screen.getByText(/Upgrade to Premium/i)).toBeOnTheScreen();
  });

  it('offers OCR extraction for pro users', async () => {
    await renderViewer({ isPro: true });
    expect(screen.getByText('Extract details')).toBeOnTheScreen();
  });

  it('shows extracted OCR details when present', async () => {
    await renderViewer({
      isPro: true,
      receipt: { ...receipt, ocrText: 'Corner Cafe 6.50', amount: 650, merchant: 'Corner Cafe' },
    });
    expect(screen.getByText(/Corner Cafe/)).toBeOnTheScreen();
    expect(screen.getByText(/Amount: \$6.50/)).toBeOnTheScreen();
  });
});
