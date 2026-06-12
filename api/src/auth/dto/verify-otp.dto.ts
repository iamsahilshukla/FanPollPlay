import { IsString, Matches, Length } from 'class-validator';

export class VerifyOtpDto {
  @IsString()
  @Matches(/^\+[1-9]\d{6,14}$/, { message: 'phone must be E.164 format' })
  phone: string;

  @IsString()
  @Length(6, 6)
  otp: string;
}
