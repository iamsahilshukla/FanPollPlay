import { Module } from '@nestjs/common';
import { ScoresController } from './scores.controller';
import { ScoresService } from './scores.service';
import { PicksModule } from '../picks/picks.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [PicksModule, AuthModule],
  controllers: [ScoresController],
  providers: [ScoresService],
})
export class ScoresModule {}
