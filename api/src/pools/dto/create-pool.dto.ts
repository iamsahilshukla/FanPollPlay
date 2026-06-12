import { IsString, IsNotEmpty, Matches } from 'class-validator';

export class CreatePoolDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @Matches(/^\+[1-9]\d{6,14}$/, { message: 'adminPhone must be E.164 format' })
  adminPhone: string;

  @IsString()
  @IsNotEmpty()
  eventId: string;
}
