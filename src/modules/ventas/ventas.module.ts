import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DetalleMetodoPago } from '../detalles-metodos-pago/domain/detalle-metodo-pago.entity';
import { DetalleVenta } from '../detalles-venta/domain/detalle-venta.entity';
import { DetalleVentaRepository } from '../detalles-venta/infrastructure/detalle-venta.repository';
import { Lote } from '../lotes/domain/lote.entity';
import { Medicamento } from '../medicamentos/domain/medicamento.entity';
import { MedicamentoRepository } from '../medicamentos/infrastructure/medicamento.repository';
import { MetodoPago } from '../metodos-pago/domain/metodo-pago.entity';
import { VentaService } from './application/venta.service';
import { Venta } from './domain/venta.entity';
import { VentaRepository } from './infrastructure/venta.repository';
import { VentaController } from './presentation/venta.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Venta,
      DetalleVenta,
      Medicamento,
      Lote,
      DetalleMetodoPago,
      MetodoPago,
    ]),
  ],
  controllers: [VentaController],
  providers: [VentaService, VentaRepository, DetalleVentaRepository, MedicamentoRepository],
  exports: [VentaService, VentaRepository],
})
export class VentasModule {}
