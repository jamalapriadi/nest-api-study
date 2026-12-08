import { IsUUID } from 'class-validator';

export class AssignRoleDto {
  @IsUUID(undefined, { message: 'Role ID harus berupa UUID yang valid' })
  readonly roleId: string;
}
