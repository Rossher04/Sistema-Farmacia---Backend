import { CreateDateColumn, Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

//src/modules/roles/domain/logs-rol.entity.ts

@Entity({ name: 'logs_roles' })
export class LogRol {
  @PrimaryGeneratedColumn({ name: 'id_log_rol' })
  id_log_rol: number;

  @Column({ type: 'varchar', length: '100' })
  descripcion: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  created_at: Date;
}
