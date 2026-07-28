import { SearchService } from './search.service';
import { CharactersRepository } from './characters.repository';
import { RedisService } from '@screening-platform/shared-redis';

describe('SearchService', () => {
  const characters = {
    findPage: jest.fn().mockResolvedValue({
      items: [{ id: 1, name: 'Rick Sanchez' }],
      total: 1,
    }),
  } as unknown as CharactersRepository;

  const redis = {
    trackActivity: jest.fn(),
  } as unknown as RedisService;

  let service: SearchService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new SearchService(characters, redis);
  });

  it('should search with text query and pagination', async () => {
    const result = await service.search({ q: 'rick', offset: 0, limit: 50 });

    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(1);
    expect(characters.findPage).toHaveBeenCalledWith(
      {
        $or: [
          { name: { $regex: 'rick', $options: 'i' } },
          { species: { $regex: 'rick', $options: 'i' } },
          { type: { $regex: 'rick', $options: 'i' } },
          { 'location.name': { $regex: 'rick', $options: 'i' } },
          { 'origin.name': { $regex: 'rick', $options: 'i' } },
        ],
      },
      0,
      50,
    );
    expect(redis.trackActivity).toHaveBeenCalled();
  });

  it('should apply filter fields', async () => {
    await service.search({ status: 'Alive', species: 'Human', gender: 'Male' });

    expect(characters.findPage).toHaveBeenCalledWith(
      {
        status: 'Alive',
        species: { $regex: 'Human', $options: 'i' },
        gender: 'Male',
      },
      0,
      50,
    );
  });
});
