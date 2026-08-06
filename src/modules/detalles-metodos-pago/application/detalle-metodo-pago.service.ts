import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';

import { BaseService } from '../../../common/base/base.service';
import { MetodoPago } from '../../metodos-pago/domain/metodo-pago.entity';
import { Venta } from '../../ventas/domain/venta.entity';
import { DetalleMetodoPago } from '../domain/detalle-metodo-pago.entity';
import { DetalleMetodoPagoRepository } from '../infrastructure/detalle-metodo-pago.repository';
import { CreateDetalleMetodoPagoDto } from './dto/create-detalle-metodo-pago.dto';
import { UpdateDetalleMetodoPagoDto } from './dto/update-detalle-metodo-pago.dto';

@Injectable()
export class DetalleMetodoPagoService extends BaseService<
  DetalleMetodoPago,
  CreateDetalleMetodoPagoDto,
  UpdateDetalleMetodoPagoDto
> {
  constructor(
    private readonly detalleMetodoPagoRepository: DetalleMetodoPagoRepository,
    private readonly dataSource: DataSource,
  ) {
    super(detalleMetodoPagoRepository, 'DetalleMetodoPago');
  }

  crear(crearDto: CreateDetalleMetodoPagoDto): Promise<DetalleMetodoPago> {
    return this.dataSource.transaction(async (manager) => {
      await this.validarVentaYMetodo(manager, crearDto.id_venta, crearDto.id_metodo_pago);

      const detalle = await manager.getRepository(DetalleMetodoPago).save(
        manager.getRepository(DetalleMetodoPago).create({
          ...crearDto,
          cantidad_detalle_metodos_pago: this.redondearMoneda(
            Number(crearDto.cantidad_detalle_metodos_pago ?? 0),
          ),
          estado_detalle_metodos_pago: crearDto.estado_detalle_metodos_pago ?? true,
        }),
      );

      await this.validarTotalPagado(manager, detalle.id_venta);
      return detalle;
    });
  }

  actualizar(
    id: number,
    actualizarDto: UpdateDetalleMetodoPagoDto,
  ): Promise<DetalleMetodoPago> {
    return this.dataSource.transaction(async (manager) => {
      const detalleRepository = manager.getRepository(DetalleMetodoPago);
      const detalleActual = await detalleRepository.findOne({
        where: { id_detalle_metodos_pago: id },
      });
      if (!detalleActual) {
        throw new NotFoundException(
          `DetalleMetodoPago con id ${id} no encontrado`,
        );
      }

      const detalleActualizado = {
        ...detalleActual,
        ...actualizarDto,
      };

      await this.validarVentaYMetodo(
        manager,
        detalleActualizado.id_venta,
        detalleActualizado.id_metodo_pago,
      );

      detalleActualizado.cantidad_detalle_metodos_pago = this.redondearMoneda(
        Number(detalleActualizado.cantidad_detalle_metodos_pago ?? 0),
      );

      const guardado = await detalleRepository.save(detalleActualizado);
      await this.validarTotalPagado(manager, detalleActual.id_venta);
      if (detalleActual.id_venta !== guardado.id_venta) {
        await this.validarTotalPagado(manager, guardado.id_venta);
      }
      return guardado;
    });
  }

  async eliminar(id: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const detalleRepository = manager.getRepository(DetalleMetodoPago);
      const detalle = await detalleRepository.findOne({
        where: { id_detalle_metodos_pago: id },
      });
      if (!detalle) {
        throw new NotFoundException(
          `DetalleMetodoPago con id ${id} no encontrado`,
        );
      }

      await detalleRepository.delete(id);
      await this.validarTotalPagado(manager, detalle.id_venta);
    });
  }

  private async validarVentaYMetodo(
    manager: EntityManager,
    idVenta: number,
    idMetodoPago: number,
  ): Promise<Venta> {
    const venta = await manager.getRepository(Venta).findOne({
      where: { id_venta: idVenta },
    });
    if (!venta) {
      throw new NotFoundException(`Venta con id ${idVenta} no encontrada.`);
    }

    const metodoPago = await manager.getRepository(MetodoPago).findOne({
      where: { id_metodo_pago: idMetodoPago },
    });
    if (!metodoPago) {
      throw new NotFoundException(
        `Metodo de pago con id ${idMetodoPago} no encontrado.`,
      );
    }
    if (metodoPago.estado_metodo_pago === false) {
      throw new BadRequestException(
        `El metodo de pago "${metodoPago.nombre_metodo_pago}" no esta activo.`,
      );
    }

    return venta;
  }

  private async validarTotalPagado(
    manager: EntityManager,
    idVenta: number,
  ): Promise<void> {
    const venta = await manager.getRepository(Venta).findOne({
      where: { id_venta: idVenta },
    });
    if (!venta) {
      throw new NotFoundException(`Venta con id ${idVenta} no encontrada.`);
    }

    const resultado = await manager
      .getRepository(DetalleMetodoPago)
      .createQueryBuilder('detalle')
      .select('COALESCE(SUM(detalle.cantidad_detalle_metodos_pago), 0)', 'total')
      .where('detalle.id_venta = :idVenta', { idVenta })
      .andWhere('detalle.estado_detalle_metodos_pago = :activo', { activo: true })
      .getRawOne<{ total: string }>();

    const totalPagado = this.redondearMoneda(Number(resultado?.total ?? 0));
    const totalVenta = this.redondearMoneda(Number(venta.total_venta ?? 0));

    if (totalPagado !== totalVenta) {
      throw new BadRequestException(
        `El monto pagado (${totalPagado.toFixed(2)}) debe coincidir con el total de la venta (${totalVenta.toFixed(2)}).`,
      );
    }
  }

  private redondearMoneda(valor: number): number {
    return Math.round((valor + Number.EPSILON) * 100) / 100;
  }
}
