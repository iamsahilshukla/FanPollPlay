import { IsString, IsNotEmpty, Length } from 'class-validator';

export class JoinPoolDto {
  @IsString()
  @IsNotEmpty()
  poolId: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @Length(6, 6)
  passcode: string;
}
