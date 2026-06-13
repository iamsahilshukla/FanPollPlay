import { Module, forwardRef } from '@nestjs/common';
import { ScoresController } from './scores.controller';
import { ScoresService } from './scores.service';
import { PicksModule } from '../picks/picks.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [forwardRef(() => PicksModule), forwardRef(() => AuthModule)],
  controllers: [ScoresController],
  providers: [ScoresService],
  exports: [ScoresService],
})
export class ScoresModule {}
