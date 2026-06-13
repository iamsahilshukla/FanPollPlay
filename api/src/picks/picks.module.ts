import { Module, forwardRef } from '@nestjs/common';
import { PicksController } from './picks.controller';
import { PicksService } from './picks.service';
import { AuthModule } from '../auth/auth.module';
import { ParticipantsModule } from '../participants/participants.module';

@Module({
  imports: [forwardRef(() => AuthModule), forwardRef(() => ParticipantsModule)],
  controllers: [PicksController],
  providers: [PicksService],
  exports: [PicksService],
})
export class PicksModule {}
