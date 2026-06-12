import { Controller, Post, Get, Body, Param, UseGuards } from '@nestjs/common';
import { PoolsService } from './pools.service';
import { CreatePoolDto } from './dto/create-pool.dto';
import { AdminJwtGuard } from '../auth/guards/admin-jwt.guard';

@Controller('pools')
export class PoolsController {
  constructor(private readonly pools: PoolsService) {}

  @Post()
  @UseGuards(AdminJwtGuard)
  createPool(@Body() dto: CreatePoolDto) {
    return this.pools.createPool(dto);
  }

  @Get(':poolId')
  getPool(@Param('poolId') poolId: string) {
    return this.pools.getPool(poolId);
  }
}
