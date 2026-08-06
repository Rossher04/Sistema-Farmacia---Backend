import { CreateDateColumn, Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

//src/modules/clientes/domain/logs-cliente.entity.ts

@Entity({ name: 'logs_clientes' })
export class LogCliente {
  @PrimaryGeneratedColumn({ name: 'id_log_cliente' })
  id_log_cliente: number;

  @Column({ type: 'varchar', length: '100' })
  descripcion: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  created_at: Date;
}
