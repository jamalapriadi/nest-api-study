import { Column, CreateDateColumn, DeleteDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import type { Relation } from "typeorm";
import { UserRole } from "../../roles/entities/user-role.entity.js";

@Entity({name:'users'})
export class User{
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({type:'varchar', length: 65})
    nama: string;

    @Column({type:'varchar', length: 65, unique: true})
    email: string;

    @Column({type:'varchar'})
    password: string;

    @Column({type:'varchar', length: 20, default: 'user'})
    role: string;

    @Column({type:'varchar', length: 65})
    phone: string;

    @Column({type:'varchar'})
    alamat: string;

    @Column({type:'varchar', length: 65, nullable:true})
    foto: string;

    @Column({type:'boolean', default: true})
    isActive: boolean;

    @OneToMany(() => UserRole, (userRole) => userRole.user)
    roles: Relation<UserRole[]>;

    @CreateDateColumn({name:'created_at'})
    createdAt: Date;

    @UpdateDateColumn({name:'updated_at'})
    updatedAt: Date;

    @DeleteDateColumn({name:'deleted_at', nullable:true})
    deletedAt: Date;
}