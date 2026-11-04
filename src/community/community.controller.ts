import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/auth.guard.js';
import { Public, Roles } from '../auth/index.js';
import {
  CommunityService,
  type AdminProfilePayload,
  type CreateReportPayload,
  type ProfilePayload,
  type ReportStatus,
  type ShopPayload,
} from './community.service.js';

@Controller()
export class CommunityController {
  constructor(private readonly communityService: CommunityService) {}

  @Public()
  @Get('categories')
  getCategories() {
    return this.communityService.getCategories();
  }

  @Roles('admin', 'moderator')
  @Post('categories')
  createCategory(@Body() body: { name: string }) {
    return this.communityService.createCategory(body);
  }

  @Roles('admin', 'moderator')
  @Patch('categories/:id')
  updateCategory(@Param('id') id: string, @Body() body: { name: string }) {
    return this.communityService.updateCategory(id, body);
  }

  @Roles('admin', 'moderator')
  @Delete('categories/:id')
  deleteCategory(@Param('id') id: string) {
    return this.communityService.deleteCategory(id);
  }

  @Roles('admin')
  @Get('admin/users')
  getUserProfiles() {
    return this.communityService.getUserProfiles();
  }

  @Roles('admin')
  @Patch('admin/users/:id')
  updateManagedProfile(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
    @Body() body: AdminProfilePayload,
  ) {
    return this.communityService.updateManagedProfile(id, request.user!.id, body);
  }

  @Get('users/profile')
  getProfile(@Req() request: AuthenticatedRequest) {
    return this.communityService.getProfile(request.user!.id);
  }

  @Patch('users/profile')
  updateProfile(
    @Req() request: AuthenticatedRequest,
    @Body() body: ProfilePayload,
  ) {
    return this.communityService.updateProfile(request.user!.id, request.user!.email, body);
  }

  @Get('shops/my-shop')
  getShop(@Req() request: AuthenticatedRequest) {
    return this.communityService.getShop(request.user!.id);
  }

  @Put('shops/my-shop')
  upsertShop(
    @Req() request: AuthenticatedRequest,
    @Body() body: ShopPayload,
  ) {
    return this.communityService.upsertShop(request.user!.id, body);
  }

  @Delete('shops/my-shop')
  deleteShop(@Req() request: AuthenticatedRequest) {
    return this.communityService.deleteShop(request.user!.id);
  }

  @Post('reports')
  createReport(
    @Req() request: AuthenticatedRequest,
    @Body() body: CreateReportPayload,
  ) {
    return this.communityService.createReport(request.user!.id, body);
  }

  @Roles('admin', 'moderator')
  @Get('reports')
  getReports() {
    return this.communityService.getReports();
  }

  @Roles('admin', 'moderator')
  @Patch('reports/:id')
  updateReportStatus(@Param('id') id: string, @Body() body: { status: ReportStatus }) {
    return this.communityService.updateReportStatus(id, body.status);
  }

  @Roles('admin', 'moderator')
  @Delete('reports/:id')
  deleteReport(@Param('id') id: string) {
    return this.communityService.deleteReport(id);
  }
}
