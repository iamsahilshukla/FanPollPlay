import { Controller, Post, Body, HttpCode } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JoinPoolDto } from './dto/join-pool.dto';
import { SendOtpDto } from './dto/send-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('participant/join')
  joinPool(@Body() dto: JoinPoolDto) {
    return this.auth.joinPool(dto);
  }

  @Post('admin/send-otp')
  @HttpCode(204)
  sendOtp(@Body() dto: SendOtpDto) {
    return this.auth.sendAdminOtp(dto.phone);
  }

  @Post('admin/verify-otp')
  verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.auth.verifyAdminOtp(dto.phone, dto.otp);
  }
}
