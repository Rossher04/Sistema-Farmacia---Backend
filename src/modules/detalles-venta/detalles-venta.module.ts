import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DetalleMetodoPago } from '../detalles-metodos-pago/domain/detalle-metodo-pago.entity';
import { Lote } from '../lotes/domain/lote.entity';
import { Medicamento } from '../medicamentos/domain/medicamento.entity';
import { Venta } from '../ventas/domain/venta.entity';
import { DetalleVentaService } from './application/detalle-venta.service';
import { DetalleVenta } from './domain/detalle-venta.entity';
import { DetalleVentaRepository } from './infrastructure/detalle-venta.repository';
import { DetalleVentaController } from './presentation/detalle-venta.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DetalleVenta,
      Venta,
      Medicamento,
      Lote,
      DetalleMetodoPago,
    ]),
  ],
  controllers: [DetalleVentaController],
  providers: [DetalleVentaService, DetalleVentaRepository],
  exports: [DetalleVentaService, DetalleVentaRepository],
})
export class DetallesVentaModule {}
