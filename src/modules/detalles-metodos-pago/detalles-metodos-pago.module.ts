import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MetodoPago } from '../metodos-pago/domain/metodo-pago.entity';
import { Venta } from '../ventas/domain/venta.entity';
import { DetalleMetodoPagoService } from './application/detalle-metodo-pago.service';
import { DetalleMetodoPago } from './domain/detalle-metodo-pago.entity';
import { DetalleMetodoPagoRepository } from './infrastructure/detalle-metodo-pago.repository';
import { DetalleMetodoPagoController } from './presentation/detalle-metodo-pago.controller';

@Module({
  imports: [TypeOrmModule.forFeature([DetalleMetodoPago, Venta, MetodoPago])],
  controllers: [DetalleMetodoPagoController],
  providers: [DetalleMetodoPagoService, DetalleMetodoPagoRepository],
  exports: [DetalleMetodoPagoService, DetalleMetodoPagoRepository],
})
export class DetallesMetodosPagoModule {}
