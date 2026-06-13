import { IsString, IsDateString, IsEnum, IsOptional, ValidateNested, IsInt, Min, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

class MatchTeamDto {
  @IsString() id: string;
  @IsString() name: string;
}

class MatchResultDto {
  @IsInt() @Min(0) homeScore: number;
  @IsInt() @Min(0) awayScore: number;
}

class PostDataDto {
  @ValidateNested()
  @Type(() => MatchResultDto)
  result: MatchResultDto;
}

export class UpsertMatchDto {
  @ValidateNested()
  @Type(() => MatchTeamDto)
  homeTeam: MatchTeamDto;

  @ValidateNested()
  @Type(() => MatchTeamDto)
  awayTeam: MatchTeamDto;

  @IsDateString()
  kickoffTime: string;

  @IsString()
  competition: string;

  @IsString()
  stage: string;

  @IsEnum(['PRE', 'LIVE', 'POST'])
  status: 'PRE' | 'LIVE' | 'POST';

  @IsOptional()
  @ValidateNested()
  @Type(() => PostDataDto)
  post?: PostDataDto;

  @IsOptional()
  @IsNumber()
  externalId?: number;
}
