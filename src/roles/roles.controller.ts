import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';
import { RolesService } from './roles.service.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';

@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  findAll() {
    return this.rolesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.rolesService.findById(id);
  }

  @Post()
  create(@Body() role: CreateRoleDto) {
    return this.rolesService.create(role);
  }

  @Put(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() role: UpdateRoleDto,
  ) {
    return this.rolesService.update(id, role);
  }

  @Delete(':id')
  remove(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.rolesService.remove(id);
  }

  @Get(':id/users')
  getUsers(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.rolesService.getUsers(id);
  }

  @Post(':id/users/:userId')
  assignUser(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('userId', new ParseUUIDPipe()) userId: string,
  ) {
    return this.rolesService.assignUser(id, userId);
  }

  @Delete(':id/users/:userId')
  removeUser(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('userId', new ParseUUIDPipe()) userId: string,
  ) {
    return this.rolesService.removeUser(id, userId);
  }

  @Get(':id/permissions')
  getPermissions(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.rolesService.getPermissions(id);
  }

  @Post(':id/permissions/:permissionId')
  assignPermission(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('permissionId', new ParseUUIDPipe()) permissionId: string,
  ) {
    return this.rolesService.assignPermission(id, permissionId);
  }

  @Delete(':id/permissions/:permissionId')
  removePermission(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('permissionId', new ParseUUIDPipe()) permissionId: string,
  ) {
    return this.rolesService.removePermission(id, permissionId);
  }
}
