import { Module } from '@nestjs/common';
import { FootballDataService } from './football-data.service';
import { FootballDataController } from './football-data.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [FootballDataController],
  providers: [FootballDataService],
  exports: [FootballDataService],
})
export class FootballDataModule {}
