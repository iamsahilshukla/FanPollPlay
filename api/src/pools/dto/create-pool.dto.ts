import { IsString, IsNotEmpty } from 'class-validator';

export class CreatePoolDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  eventId: string;
}
