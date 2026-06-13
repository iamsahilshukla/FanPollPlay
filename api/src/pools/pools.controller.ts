import { Controller, Post, Get, Body, Param, UseGuards, Req } from '@nestjs/common';
import { Request } from 'express';
import { PoolsService } from './pools.service';
import { CreatePoolDto } from './dto/create-pool.dto';
import { AdminJwtGuard } from '../auth/guards/admin-jwt.guard';

@Controller('pools')
export class PoolsController {
  constructor(private readonly pools: PoolsService) {}

  @Post()
  @UseGuards(AdminJwtGuard)
  createPool(@Body() dto: CreatePoolDto, @Req() req: Request & { admin: { sub: string } }) {
    return this.pools.createPool({ ...dto, adminPhone: req.admin.sub })
  }

  @Get()
  @UseGuards(AdminJwtGuard)
  listMyPools(@Req() req: Request & { admin: { sub: string } }) {
    return this.pools.listPoolsByAdmin(req.admin.sub);
  }

  @Get(':poolId')
  getPool(@Param('poolId') poolId: string) {
    return this.pools.getPool(poolId);
  }
}
