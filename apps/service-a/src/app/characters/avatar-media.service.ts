import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import axios, { AxiosError } from 'axios';
import { access, readFile, writeFile } from 'fs/promises';
import { join } from 'path';
import { AppConfig, CONFIG_TOKEN } from '@screening-platform/shared-config';
import { ensureDir } from '@screening-platform/shared-utilities';

const AVATAR_FILE_RE = /^\d+\.jpeg$/;
const UPSTREAM_COOLDOWN_MS = 60_000;

@Injectable()
export class AvatarMediaService {
  private readonly logger = new Logger(AvatarMediaService.name);
  private readonly inflight = new Map<string, Promise<Buffer>>();
  private upstreamCooldownUntil = 0;

  constructor(@Inject(CONFIG_TOKEN) private readonly config: AppConfig) {}

  async getAvatar(filename: string): Promise<Buffer> {
    if (!AVATAR_FILE_RE.test(filename)) {
      throw new BadRequestException('Invalid avatar filename');
    }

    const cachePath = join(this.config.dataDir, 'avatars', filename);
    try {
      await access(cachePath);
      return await readFile(cachePath);
    } catch {
      // cache miss
    }

    const pending = this.inflight.get(filename);
    if (pending) {
      return pending;
    }

    const load = this.fetchAndCache(filename, cachePath).finally(() => {
      this.inflight.delete(filename);
    });
    this.inflight.set(filename, load);
    return load;
  }

  private async fetchAndCache(filename: string, cachePath: string): Promise<Buffer> {
    const now = Date.now();
    if (now < this.upstreamCooldownUntil) {
      throw new ServiceUnavailableException(
        'Avatar upstream rate-limited; retry shortly',
      );
    }

    const url = `${this.config.rickMortyApiUrl}/character/avatar/${filename}`;
    try {
      const response = await axios.get<ArrayBuffer>(url, {
        responseType: 'arraybuffer',
        timeout: 15_000,
        validateStatus: (status) => status === 200,
      });
      const buffer = Buffer.from(response.data);
      await ensureDir(join(this.config.dataDir, 'avatars'));
      await writeFile(cachePath, buffer);
      return buffer;
    } catch (err) {
      const status = (err as AxiosError)?.response?.status;
      if (status === 429) {
        const retryAfter = Number(
          (err as AxiosError).response?.headers?.['retry-after'],
        );
        const waitMs =
          Number.isFinite(retryAfter) && retryAfter > 0
            ? retryAfter * 1000
            : UPSTREAM_COOLDOWN_MS;
        this.upstreamCooldownUntil = Date.now() + waitMs;
        this.logger.warn(
          `Avatar upstream 429 for ${filename}; cooling down ${waitMs}ms`,
        );
        throw new ServiceUnavailableException(
          'Avatar upstream rate-limited; retry shortly',
        );
      }
      this.logger.warn(`Avatar fetch failed for ${filename}: ${String(err)}`);
      throw new ServiceUnavailableException('Avatar temporarily unavailable');
    }
  }
}
