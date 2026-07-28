import { Controller, Get, Header, Param, StreamableFile } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AvatarMediaService } from './avatar-media.service';

@ApiTags('media')
@Controller('media/rm-avatar')
export class AvatarMediaController {
  constructor(private readonly avatars: AvatarMediaService) {}

  @Get(':filename')
  @Header('Cache-Control', 'public, max-age=604800, immutable')
  async get(@Param('filename') filename: string): Promise<StreamableFile> {
    const buffer = await this.avatars.getAvatar(filename);
    return new StreamableFile(buffer, {
      type: 'image/jpeg',
      disposition: `inline; filename="${filename}"`,
    });
  }
}
