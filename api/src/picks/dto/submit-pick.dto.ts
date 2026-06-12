import { IsEnum, IsOptional, ValidateNested, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

class ExactScoreDto {
  @IsInt()
  @Min(0)
  @Max(20)
  home: number;

  @IsInt()
  @Min(0)
  @Max(20)
  away: number;
}

export class SubmitPickDto {
  @IsEnum(['HOME', 'DRAW', 'AWAY'])
  result: 'HOME' | 'DRAW' | 'AWAY';

  @IsOptional()
  @ValidateNested()
  @Type(() => ExactScoreDto)
  exactScore?: ExactScoreDto | null;
}
