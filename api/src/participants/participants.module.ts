import { Module, forwardRef } from '@nestjs/common';
import { ParticipantsController } from './participants.controller';
import { ParticipantsService } from './participants.service';
import { AuthModule } from '../auth/auth.module';
import { PicksModule } from '../picks/picks.module';

@Module({
  imports: [forwardRef(() => AuthModule), PicksModule],
  controllers: [ParticipantsController],
  providers: [ParticipantsService],
  exports: [ParticipantsService],
})
export class ParticipantsModule {}
