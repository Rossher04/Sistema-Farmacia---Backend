import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';

import { BaseService } from '../../../common/base/base.service';
import { DetalleMetodoPago } from '../../detalles-metodos-pago/domain/detalle-metodo-pago.entity';
import { Lote } from '../../lotes/domain/lote.entity';
import { Medicamento } from '../../medicamentos/domain/medicamento.entity';
import { Venta } from '../../ventas/domain/venta.entity';
import { DetalleVenta } from '../domain/detalle-venta.entity';
import { DetalleVentaRepository } from '../infrastructure/detalle-venta.repository';
import { CreateDetalleVentaDto } from './dto/create-detalle-venta.dto';
import { UpdateDetalleVentaDto } from './dto/update-detalle-venta.dto';

@Injectable()
export class DetalleVentaService extends BaseService<
  DetalleVenta,
  CreateDetalleVentaDto,
  UpdateDetalleVentaDto
> {
  constructor(
    private readonly detalleVentaRepository: DetalleVentaRepository,
    private readonly dataSource: DataSource,
  ) {
    super(detalleVentaRepository, 'DetalleVenta');
  }

  crear(crearDto: CreateDetalleVentaDto): Promise<DetalleVenta> {
    return this.crearVarios([crearDto]).then((detalles) => detalles[0]);
  }

  crearVarios(crearDtos: CreateDetalleVentaDto[]): Promise<DetalleVenta[]> {
    return this.dataSource.transaction((manager) =>
      this.guardarDetallesCalculados(manager, crearDtos),
    );
  }

  actualizar(
    id: number,
    actualizarDto: UpdateDetalleVentaDto,
  ): Promise<DetalleVenta> {
    return this.dataSource.transaction(async (manager) => {
      const detalleRepository = manager.getRepository(DetalleVenta);
      const detalleActual = await detalleRepository.findOne({
        where: { id_detalle_venta: id },
      });
      if (!detalleActual) {
        throw new NotFoundException(`DetalleVenta con id ${id} no encontrado`);
      }

      if (detalleActual.estado_detalle_venta !== false) {
        await this.aplicarMovimientoInventario(manager, detalleActual, 1);
      }

      const detallePreparado = await this.prepararDetalle(manager, {
        ...detalleActual,
        ...actualizarDto,
      });

      if (detallePreparado.estado_detalle_venta !== false) {
        await this.aplicarMovimientoInventario(manager, detallePreparado, -1);
      }

      const detalleGuardado = await detalleRepository.save({
        ...detalleActual,
        ...detallePreparado,
      });

      await this.recalcularYValidarVenta(manager, detalleActual.id_venta);
      if (detalleActual.id_venta !== detalleGuardado.id_venta) {
        await this.recalcularYValidarVenta(manager, detalleGuardado.id_venta);
      }

      return detalleGuardado;
    });
  }

  async eliminar(id: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const detalleRepository = manager.getRepository(DetalleVenta);
      const detalle = await detalleRepository.findOne({
        where: { id_detalle_venta: id },
      });
      if (!detalle) {
        throw new NotFoundException(`DetalleVenta con id ${id} no encontrado`);
      }

      if (detalle.estado_detalle_venta !== false) {
        await this.aplicarMovimientoInventario(manager, detalle, 1);
      }

      await detalleRepository.delete(id);
      await this.recalcularYValidarVenta(manager, detalle.id_venta);
    });
  }

  private async guardarDetallesCalculados(
    manager: EntityManager,
    detalles: CreateDetalleVentaDto[],
  ): Promise<DetalleVenta[]> {
    if (detalles.length === 0) {
      throw new BadRequestException('Debe enviar al menos un detalle de venta.');
    }

    const detalleRepository = manager.getRepository(DetalleVenta);
    const ventasAActualizar = new Set<number>();
    const detallesParaGuardar: DetalleVenta[] = [];

    for (const detalle of detalles) {
      const detallePreparado = await this.prepararDetalle(manager, detalle);
      if (detallePreparado.estado_detalle_venta !== false) {
        await this.aplicarMovimientoInventario(manager, detallePreparado, -1);
      }
      detallesParaGuardar.push(detalleRepository.create(detallePreparado));
      ventasAActualizar.add(detallePreparado.id_venta);
    }

    const detallesGuardados = await detalleRepository.save(detallesParaGuardar);

    for (const idVenta of ventasAActualizar) {
      await this.recalcularYValidarVenta(manager, idVenta);
    }

    return detallesGuardados;
  }

  private async prepararDetalle(
    manager: EntityManager,
    detalle: CreateDetalleVentaDto | (DetalleVenta & UpdateDetalleVentaDto),
  ): Promise<Partial<DetalleVenta> & CreateDetalleVentaDto> {
    const venta = await manager.getRepository(Venta).findOne({
      where: { id_venta: detalle.id_venta },
    });
    if (!venta) {
      throw new NotFoundException(`Venta con id ${detalle.id_venta} no encontrada.`);
    }

    const medicamento = await manager.getRepository(Medicamento).findOne({
      where: { id_medicamento: detalle.id_medicamento },
    });
    if (!medicamento) {
      throw new NotFoundException(
        `Medicamento con id ${detalle.id_medicamento} no encontrado.`,
      );
    }
    if (medicamento.estado_medicamento === false) {
      throw new BadRequestException(
        `El medicamento "${medicamento.nombre_medicamento}" no esta activo.`,
      );
    }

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
    }

    const cantidad = Number(detalle.cantidad_detalle_venta ?? 0);

    return {
      id_venta: detalle.id_venta,
      id_medicamento: detalle.id_medicamento,
      id_lote: detalle.id_lote,
      cantidad_detalle_venta: cantidad,
      subtotal_detalle_venta: this.redondearMoneda(
        Number(medicamento.precio_venta ?? 0) * cantidad,
      ),
      estado_detalle_venta: detalle.estado_detalle_venta ?? true,
    };
  }

  private async aplicarMovimientoInventario(
    manager: EntityManager,
    detalle: Pick<
      DetalleVenta,
      'id_medicamento' | 'id_lote' | 'cantidad_detalle_venta'
    >,
    signo: 1 | -1,
  ): Promise<void> {
    const cantidad = Number(detalle.cantidad_detalle_venta ?? 0) * signo;
    const medicamentoRepository = manager.getRepository(Medicamento);
    const loteRepository = manager.getRepository(Lote);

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
        `Stock insuficiente para "${medicamento.nombre_medicamento}". Disponible: ${medicamento.existencia_total_medicamento ?? 0}.`,
      );
    }
    medicamento.existencia_total_medicamento = nuevaExistenciaMedicamento;
    await medicamentoRepository.save(medicamento);

    if (detalle.id_lote) {
      const lote = await loteRepository.findOne({
        where: { id_lote: detalle.id_lote },
      });
      if (!lote) {
        throw new NotFoundException(`Lote con id ${detalle.id_lote} no encontrado.`);
      }
      const nuevaExistenciaLote = Number(lote.existencia_lote ?? 0) + cantidad;
      if (nuevaExistenciaLote < 0) {
        throw new BadRequestException(
          `Stock insuficiente en el lote ${detalle.id_lote}. Disponible: ${lote.existencia_lote ?? 0}.`,
        );
      }
      lote.existencia_lote = nuevaExistenciaLote;
      await loteRepository.save(lote);
    }
  }

  private async recalcularYValidarVenta(
    manager: EntityManager,
    idVenta: number,
  ): Promise<void> {
    const resultadoTotal = await manager
      .getRepository(DetalleVenta)
      .createQueryBuilder('detalle')
      .select('COALESCE(SUM(detalle.subtotal_detalle_venta), 0)', 'total')
      .where('detalle.id_venta = :idVenta', { idVenta })
      .andWhere('detalle.estado_detalle_venta = :activo', { activo: true })
      .getRawOne<{ total: string }>();

    const totalVenta = this.redondearMoneda(Number(resultadoTotal?.total ?? 0));
    await manager.getRepository(Venta).update(idVenta, { total_venta: totalVenta });

    const resultadoPagos = await manager
      .getRepository(DetalleMetodoPago)
      .createQueryBuilder('detalle')
      .select('COALESCE(SUM(detalle.cantidad_detalle_metodos_pago), 0)', 'total')
      .where('detalle.id_venta = :idVenta', { idVenta })
      .andWhere('detalle.estado_detalle_metodos_pago = :activo', { activo: true })
      .getRawOne<{ total: string }>();

    const totalPagado = this.redondearMoneda(Number(resultadoPagos?.total ?? 0));
    if (totalPagado !== totalVenta) {
      throw new BadRequestException(
        `Los pagos registrados (${totalPagado.toFixed(2)}) deben coincidir con el total de la venta (${totalVenta.toFixed(2)}).`,
      );
    }
  }

  private redondearMoneda(valor: number): number {
    return Math.round((valor + Number.EPSILON) * 100) / 100;
  }
}
