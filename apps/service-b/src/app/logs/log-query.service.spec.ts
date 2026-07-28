import { LogQueryService } from './log-query.service';
import { LogsRepository } from './logs.repository';

describe('LogQueryService', () => {
  const logs = {
    findPage: jest.fn().mockResolvedValue({ items: [], total: 0 }),
  } as unknown as LogsRepository;

  let service: LogQueryService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new LogQueryService(logs);
  });

  it('should build date range filter', async () => {
    await service.query({
      from: '2026-01-01T00:00:00.000Z',
      to: '2026-07-01T00:00:00.000Z',
      action: undefined,
      endpoint: undefined,
      status: undefined,
    });

    expect(logs.findPage).toHaveBeenCalledWith(
      expect.objectContaining({
        timestamp: expect.objectContaining({
          $gte: new Date('2026-01-01T00:00:00.000Z').getTime(),
          $lte: new Date('2026-07-01T00:00:00.000Z').getTime(),
        }),
      }),
      0,
      50,
    );
  });
});
