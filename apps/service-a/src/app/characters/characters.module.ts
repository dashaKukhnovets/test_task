import { Module } from '@nestjs/common';
import { CharactersController } from './characters.controller';
import { AvatarMediaController } from './avatar-media.controller';
import { CharactersRepository } from './characters.repository';
import { SearchService } from './search.service';
import { AvatarMediaService } from './avatar-media.service';

@Module({
  controllers: [CharactersController, AvatarMediaController],
  providers: [CharactersRepository, SearchService, AvatarMediaService],
  exports: [CharactersRepository, SearchService],
})
export class CharactersModule {}
