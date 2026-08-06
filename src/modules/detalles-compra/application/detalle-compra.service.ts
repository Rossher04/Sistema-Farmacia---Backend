import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';

import { BaseService } from '../../../common/base/base.service';
import { Compra } from '../../compras/domain/compra.entity';
import { Lote } from '../../lotes/domain/lote.entity';
import { Medicamento } from '../../medicamentos/domain/medicamento.entity';
import { DetalleCompra } from '../domain/detalle-compra.entity';
import { DetalleCompraRepository } from '../infrastructure/detalle-compra.repository';
import { CreateDetalleCompraDto } from './dto/create-detalle-compra.dto';
import { UpdateDetalleCompraDto } from './dto/update-detalle-compra.dto';

@Injectable()
export class DetalleCompraService extends BaseService<
  DetalleCompra,
  CreateDetalleCompraDto,
  UpdateDetalleCompraDto
> {
  constructor(
    private readonly detalleCompraRepository: DetalleCompraRepository,
    private readonly dataSource: DataSource,
  ) {
    super(detalleCompraRepository, 'DetalleCompra');
  }

  crear(crearDto: CreateDetalleCompraDto): Promise<DetalleCompra> {
    return this.dataSource.transaction(async (manager) => {
      const detalle = await this.prepararDetalle(manager, crearDto, true);
      await this.aplicarMovimientoInventario(manager, detalle, 1);

      const guardado = await manager.getRepository(DetalleCompra).save(
        manager.getRepository(DetalleCompra).create(detalle),
      );
      await this.recalcularTotalCompra(manager, guardado.id_compra);
      return guardado;
    });
  }

  actualizar(
    id: number,
    actualizarDto: UpdateDetalleCompraDto,
  ): Promise<DetalleCompra> {
    return this.dataSource.transaction(async (manager) => {
      const detalleRepository = manager.getRepository(DetalleCompra);
      const detalleActual = await detalleRepository.findOne({
        where: { id_detalle_compra: id },
      });
      if (!detalleActual) {
        throw new NotFoundException(`DetalleCompra con id ${id} no encontrado`);
      }

      if (detalleActual.estado_compra !== false) {
        await this.aplicarMovimientoInventario(manager, detalleActual, -1);
      }

      const datosActualizados = await this.prepararDetalle(
        manager,
        {
          ...detalleActual,
          ...actualizarDto,
        },
        Object.prototype.hasOwnProperty.call(actualizarDto, 'subtotal_compra'),
      );

      if (datosActualizados.estado_compra !== false) {
        await this.aplicarMovimientoInventario(manager, datosActualizados, 1);
      }

      const guardado = await detalleRepository.save({
        ...detalleActual,
        ...datosActualizados,
      });

      await this.recalcularTotalCompra(manager, detalleActual.id_compra);
      if (detalleActual.id_compra !== guardado.id_compra) {
        await this.recalcularTotalCompra(manager, guardado.id_compra);
      }

      return guardado;
    });
  }

  async eliminar(id: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const detalleRepository = manager.getRepository(DetalleCompra);
      const detalle = await detalleRepository.findOne({
        where: { id_detalle_compra: id },
      });
      if (!detalle) {
        throw new NotFoundException(`DetalleCompra con id ${id} no encontrado`);
      }

      if (detalle.estado_compra !== false) {
        await this.aplicarMovimientoInventario(manager, detalle, -1);
      }

      await detalleRepository.delete(id);
      await this.recalcularTotalCompra(manager, detalle.id_compra);
    });
  }

  private async prepararDetalle(
    manager: EntityManager,
    detalle: CreateDetalleCompraDto | (DetalleCompra & UpdateDetalleCompraDto),
    respetarSubtotalEnviado: boolean,
  ): Promise<Partial<DetalleCompra> & CreateDetalleCompraDto> {
    const compra = await manager.getRepository(Compra).findOne({
      where: { id_compra: detalle.id_compra },
    });
    if (!compra) {
      throw new NotFoundException(`Compra con id ${detalle.id_compra} no encontrada.`);
    }

    const medicamento = await manager.getRepository(Medicamento).findOne({
      where: { id_medicamento: detalle.id_medicamento },
    });
    if (!medicamento) {
      throw new NotFoundException(
        `Medicamento con id ${detalle.id_medicamento} no encontrado.`,
      );
    }

    let precioUnitario = Number(medicamento.precio_mayorista ?? 0);
    if (detalle.id_lote) {
      const lote = await manager.getRepository(Lote).findOne({
        where: { id_lote: detalle.id_lote },
      });
      if (!lote) {
        throw new NotFoundException(`Lote con id ${detalle.id_lote} no encontrado.`);
      }
      if (lote.id_medicamento !== detalle.id_medicamento) {
        throw new BadRequestException(
          `El lote ${detalle.id_lote} no pertenece al medicamento seleccionado.`,
        );
      }
      precioUnitario = Number(lote.precio_lote ?? precioUnitario);
    }

    const cantidad = Number(detalle.cantidad_compra ?? 0);
    const subtotal =
      respetarSubtotalEnviado &&
      detalle.subtotal_compra !== undefined &&
      detalle.subtotal_compra !== null
        ? Number(detalle.subtotal_compra)
        : this.redondearMoneda(precioUnitario * cantidad);

    return {
      id_compra: detalle.id_compra,
      id_proveedor: detalle.id_proveedor ?? compra.id_proveedor,
      id_medicamento: detalle.id_medicamento,
      id_lote: detalle.id_lote,
      cantidad_compra: cantidad,
      subtotal_compra: this.redondearMoneda(subtotal),
      estado_compra: detalle.estado_compra ?? true,
    };
  }

  private async aplicarMovimientoInventario(
    manager: EntityManager,
    detalle: Pick<
      DetalleCompra,
      'id_medicamento' | 'id_lote' | 'cantidad_compra'
    >,
    signo: 1 | -1,
  ): Promise<void> {
    const cantidad = Number(detalle.cantidad_compra ?? 0) * signo;
    const medicamentoRepository = manager.getRepository(Medicamento);
    const medicamento = await medicamentoRepository.findOne({
      where: { id_medicamento: detalle.id_medicamento },
    });
    if (!medicamento) {
      throw new NotFoundException(
        `Medicamento con id ${detalle.id_medicamento} no encontrado.`,
      );
    }

    const nuevaExistenciaMedicamento =
      Number(medicamento.existencia_total_medicamento ?? 0) + cantidad;
    if (nuevaExistenciaMedicamento < 0) {
      throw new BadRequestException(
        `No se puede revertir la compra porque dejaria stock negativo para "${medicamento.nombre_medicamento}".`,
      );
    }
    medicamento.existencia_total_medicamento = nuevaExistenciaMedicamento;
    await medicamentoRepository.save(medicamento);

    if (detalle.id_lote) {
      const loteRepository = manager.getRepository(Lote);
      const lote = await loteRepository.findOne({
        where: { id_lote: detalle.id_lote },
      });
      if (!lote) {
        throw new NotFoundException(`Lote con id ${detalle.id_lote} no encontrado.`);
      }
      const nuevaExistenciaLote = Number(lote.existencia_lote ?? 0) + cantidad;
      if (nuevaExistenciaLote < 0) {
        throw new BadRequestException(
          `No se puede revertir la compra porque dejaria stock negativo en el lote ${detalle.id_lote}.`,
        );
      }
      lote.existencia_lote = nuevaExistenciaLote;
      await loteRepository.save(lote);
    }
  }

  private async recalcularTotalCompra(
    manager: EntityManager,
    idCompra: number,
  ): Promise<void> {
    const resultado = await manager
      .getRepository(DetalleCompra)
      .createQueryBuilder('detalle')
      .select('COALESCE(SUM(detalle.subtotal_compra), 0)', 'total')
      .where('detalle.id_compra = :idCompra', { idCompra })
      .andWhere('detalle.estado_compra = :activo', { activo: true })
      .getRawOne<{ total: string }>();

    await manager.getRepository(Compra).update(idCompra, {
      total_compra: this.redondearMoneda(Number(resultado?.total ?? 0)),
    });
  }

  private redondearMoneda(valor: number): number {
    return Math.round((valor + Number.EPSILON) * 100) / 100;
  }
}
