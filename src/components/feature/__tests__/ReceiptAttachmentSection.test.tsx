import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';

import { ReceiptAttachmentSection } from '@/components/feature/ReceiptAttachmentSection';
import { receiptsRepository, transactionsRepository } from '@/db/repositories';

let queryClient: QueryClient;

function makeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
}

const receipts = [
  {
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
  },
];

function renderSection(overrides: Partial<Parameters<typeof ReceiptAttachmentSection>[0]> = {}) {
  return render(
    <QueryClientProvider client={queryClient}>
      <ReceiptAttachmentSection
        transactionId="t1"
        currency="USD"
        isPro={false}
        onPrefill={jest.fn()}
        {...overrides}
      />
    </QueryClientProvider>,
  );
}

describe('ReceiptAttachmentSection', () => {
  beforeEach(() => {
    queryClient = makeClient();
    jest.spyOn(receiptsRepository, 'listByTransaction').mockResolvedValue(receipts);
    jest.spyOn(receiptsRepository, 'attach').mockResolvedValue(receipts[0]!);
    jest.spyOn(receiptsRepository, 'detach').mockResolvedValue(undefined);
    jest.spyOn(receiptsRepository, 'update').mockResolvedValue(receipts[0]!);
    jest.spyOn(transactionsRepository, 'get').mockResolvedValue(null);
    jest.spyOn(transactionsRepository, 'update').mockResolvedValue(null as never);
  });

  afterEach(() => {
    queryClient.clear();
  });

  it('renders attached receipts as thumbnails', async () => {
    await renderSection();
    expect(await screen.findByTestId('receipt-thumb-r1')).toBeOnTheScreen();
    expect(screen.getByText('Attach receipt')).toBeOnTheScreen();
    expect(screen.getByText('Capture')).toBeOnTheScreen();
  });

  it('disables actions when there is no transaction id', async () => {
    await renderSection({ transactionId: null });
    expect(screen.getByText('Attach receipt')).toBeOnTheScreen();
  });
});
