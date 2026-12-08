import { IsUUID } from 'class-validator';

export class AssignPermissionDto {
  @IsUUID(undefined, { message: 'Permission ID harus berupa UUID yang valid' })
  readonly permissionId: string;
}
