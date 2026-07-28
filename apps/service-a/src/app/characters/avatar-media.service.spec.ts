import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { AvatarMediaService } from './avatar-media.service';
import { AppConfig } from '@screening-platform/shared-config';
import { mkdir, readFile, rm, writeFile } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';

jest.mock('axios');
import axios from 'axios';

const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('AvatarMediaService', () => {
  let service: AvatarMediaService;
  let dataDir: string;
  const config = () =>
    ({
      dataDir,
      rickMortyApiUrl: 'https://rickandmortyapi.com/api',
    }) as AppConfig;

  beforeEach(async () => {
    dataDir = join(tmpdir(), `avatar-cache-${Date.now()}-${Math.random()}`);
    await mkdir(join(dataDir, 'avatars'), { recursive: true });
    service = new AvatarMediaService(config());
    mockedAxios.get.mockReset();
  });

  afterEach(async () => {
    await rm(dataDir, { recursive: true, force: true });
  });

  it('rejects invalid filenames', async () => {
    await expect(service.getAvatar('../x.jpeg')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('serves from disk cache without hitting upstream', async () => {
    const file = join(dataDir, 'avatars', '1.jpeg');
    await writeFile(file, Buffer.from([1, 2, 3]));

    const buf = await service.getAvatar('1.jpeg');
    expect(Buffer.from(buf)).toEqual(Buffer.from([1, 2, 3]));
    expect(mockedAxios.get).not.toHaveBeenCalled();
  });

  it('fetches upstream once and writes disk cache', async () => {
    mockedAxios.get.mockResolvedValue({
      data: new Uint8Array([9, 9, 9]).buffer,
    });

    const buf = await service.getAvatar('2.jpeg');
    expect(Buffer.from(buf)).toEqual(Buffer.from([9, 9, 9]));
    expect(mockedAxios.get).toHaveBeenCalledWith(
      'https://rickandmortyapi.com/api/character/avatar/2.jpeg',
      expect.objectContaining({ responseType: 'arraybuffer' }),
    );
    expect(await readFile(join(dataDir, 'avatars', '2.jpeg'))).toEqual(
      Buffer.from([9, 9, 9]),
    );
  });

  it('maps upstream 429 to ServiceUnavailable and cools down', async () => {
    mockedAxios.get.mockRejectedValue({
      response: { status: 429, headers: { 'retry-after': '2' } },
    });

    await expect(service.getAvatar('3.jpeg')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    await expect(service.getAvatar('4.jpeg')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    // Second call should not hit axios while cooling down.
    expect(mockedAxios.get).toHaveBeenCalledTimes(1);
  });
});
