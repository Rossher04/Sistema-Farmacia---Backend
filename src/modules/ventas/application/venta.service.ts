import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';

import { BaseService } from '../../../common/base/base.service';
import { DetalleMetodoPago } from '../../detalles-metodos-pago/domain/detalle-metodo-pago.entity';
import { DetalleVenta } from '../../detalles-venta/domain/detalle-venta.entity';
import { Lote } from '../../lotes/domain/lote.entity';
import { Medicamento } from '../../medicamentos/domain/medicamento.entity';
import { MetodoPago } from '../../metodos-pago/domain/metodo-pago.entity';
import { Venta } from '../domain/venta.entity';
import { VentaRepository } from '../infrastructure/venta.repository';
import { CreatePagoVentaDto, CreateVentaDto } from './dto/create-venta.dto';
import { UpdateVentaDto } from './dto/update-venta.dto';

@Injectable()
export class VentaService extends BaseService<
  Venta,
  CreateVentaDto,
  UpdateVentaDto
> {
  constructor(
    private readonly ventaRepository: VentaRepository,
    private readonly dataSource: DataSource,
  ) {
    super(ventaRepository, 'Venta');
  }

  async crear(crearDto: CreateVentaDto): Promise<Venta> {
    const {
      detalles = [],
      pagos = [],
      total_venta: _totalIgnorado,
      ...datosVenta
    } = crearDto;

    if (detalles.length === 0) {
      throw new BadRequestException('La venta debe incluir al menos un detalle.');
    }
    if (pagos.length === 0) {
      throw new BadRequestException('La venta debe incluir al menos un metodo de pago.');
    }

    return this.dataSource.transaction(async (manager) => {
      const detallesCalculados = await this.calcularDetalles(manager, detalles);
      const totalVenta = this.redondearMoneda(
        detallesCalculados.reduce(
          (total, detalle) => total + detalle.subtotal_detalle_venta,
          0,
        ),
      );

      const venta = await manager.getRepository(Venta).save(
        manager.getRepository(Venta).create({
          ...datosVenta,
          total_venta: totalVenta,
        }),
      );

      const detallesGuardados = await manager.getRepository(DetalleVenta).save(
        detallesCalculados.map((detalle) =>
          manager.getRepository(DetalleVenta).create({
            ...detalle,
            id_venta: venta.id_venta,
            estado_detalle_venta: true,
          }),
        ),
      );

      const pagosGuardados = await this.guardarPagos(
        manager,
        venta.id_venta,
        pagos,
        totalVenta,
      );

      (venta as Venta & { detalles?: DetalleVenta[] }).detalles = detallesGuardados;
      (venta as Venta & { pagos?: DetalleMetodoPago[] }).pagos = pagosGuardados;
      return venta;
    });
  }

  async actualizar(id: number, actualizarDto: UpdateVentaDto): Promise<Venta> {
    const { detalles, pagos, total_venta: _totalIgnorado, ...datosVenta } =
      actualizarDto;

    return this.dataSource.transaction(async (manager) => {
      const ventaRepository = manager.getRepository(Venta);
      const venta = await ventaRepository.findOne({ where: { id_venta: id } });
      if (!venta) {
        throw new NotFoundException(`Venta con id ${id} no encontrado`);
      }

      let totalVenta = Number(venta.total_venta ?? 0);

      if (detalles !== undefined) {
        if (detalles.length === 0) {
          throw new BadRequestException('La venta debe incluir al menos un detalle.');
        }

        await this.revertirDetallesVenta(manager, id);
        const detallesCalculados = await this.calcularDetalles(manager, detalles);
        totalVenta = this.redondearMoneda(
          detallesCalculados.reduce(
            (total, detalle) => total + detalle.subtotal_detalle_venta,
            0,
          ),
        );

        await manager.getRepository(DetalleVenta).save(
          detallesCalculados.map((detalle) =>
            manager.getRepository(DetalleVenta).create({
              ...detalle,
              id_venta: id,
              estado_detalle_venta: true,
            }),
          ),
        );
      }

      const ventaActualizada = await ventaRepository.save({
        ...venta,
        ...datosVenta,
        total_venta: totalVenta,
      });

      if (pagos !== undefined) {
        await this.reemplazarPagosVenta(manager, id, pagos, totalVenta);
      } else if (detalles !== undefined) {
        await this.validarPagosVenta(manager, id, totalVenta);
      }

      return ventaActualizada;
    });
  }

  async eliminar(id: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const ventaRepository = manager.getRepository(Venta);
      const venta = await ventaRepository.findOne({ where: { id_venta: id } });
      if (!venta) {
        throw new NotFoundException(`Venta con id ${id} no encontrado`);
      }

      await this.revertirDetallesVenta(manager, id);
      await manager.getRepository(DetalleMetodoPago).delete({ id_venta: id });
      await ventaRepository.delete(id);
    });
  }

  private async calcularDetalles(
    manager: EntityManager,
    detalles: NonNullable<CreateVentaDto['detalles']>,
  ): Promise<
    Array<{
      id_medicamento: number;
      id_lote?: number;
      cantidad_detalle_venta: number;
      subtotal_detalle_venta: number;
    }>
  > {
    const detallesCalculados: Array<{
      id_medicamento: number;
      id_lote?: number;
      cantidad_detalle_venta: number;
      subtotal_detalle_venta: number;
    }> = [];

    for (const detalle of detalles) {
      const cantidad = Number(detalle.cantidad_detalle_venta);
      await this.validarYAplicarSalidaInventario(
        manager,
        detalle.id_medicamento,
        detalle.id_lote,
        cantidad,
      );

      const medicamento = await manager.getRepository(Medicamento).findOne({
        where: { id_medicamento: detalle.id_medicamento },
      });
      if (!medicamento) {
        throw new NotFoundException(
          `Medicamento con id ${detalle.id_medicamento} no encontrado.`,
        );
      }

      detallesCalculados.push({
        id_medicamento: detalle.id_medicamento,
        id_lote: detalle.id_lote,
        cantidad_detalle_venta: cantidad,
        subtotal_detalle_venta: this.redondearMoneda(
          Number(medicamento.precio_venta ?? 0) * cantidad,
        ),
      });
    }

    return detallesCalculados;
  }

  private async validarYAplicarSalidaInventario(
    manager: EntityManager,
    idMedicamento: number,
    idLote: number | undefined,
    cantidad: number,
  ): Promise<void> {
    const medicamentoRepository = manager.getRepository(Medicamento);
    const loteRepository = manager.getRepository(Lote);

    const medicamento = await medicamentoRepository.findOne({
      where: { id_medicamento: idMedicamento },
    });
    if (!medicamento) {
      throw new NotFoundException(`Medicamento con id ${idMedicamento} no encontrado.`);
    }
    if (!medicamento.estado_medicamento) {
      throw new BadRequestException(
        `El medicamento "${medicamento.nombre_medicamento}" no esta activo.`,
      );
    }

    const existenciaMedicamento = Number(medicamento.existencia_total_medicamento ?? 0);
    if (existenciaMedicamento < cantidad) {
      throw new BadRequestException(
        `Stock insuficiente para "${medicamento.nombre_medicamento}". Disponible: ${existenciaMedicamento}.`,
      );
    }

    if (idLote) {
      const lote = await loteRepository.findOne({ where: { id_lote: idLote } });
      if (!lote) {
        throw new NotFoundException(`Lote con id ${idLote} no encontrado.`);
      }
      if (lote.id_medicamento !== idMedicamento) {
        throw new BadRequestException(
          `El lote ${idLote} no pertenece al medicamento seleccionado.`,
        );
      }
      const existenciaLote = Number(lote.existencia_lote ?? 0);
      if (existenciaLote < cantidad) {
        throw new BadRequestException(
          `Stock insuficiente en el lote ${idLote}. Disponible: ${existenciaLote}.`,
        );
      }
      lote.existencia_lote = existenciaLote - cantidad;
      await loteRepository.save(lote);
    }

    medicamento.existencia_total_medicamento = existenciaMedicamento - cantidad;
    await medicamentoRepository.save(medicamento);
  }

  private async revertirDetallesVenta(
    manager: EntityManager,
    idVenta: number,
  ): Promise<void> {
    const detalleRepository = manager.getRepository(DetalleVenta);
    const detallesActuales = await detalleRepository.find({
      where: { id_venta: idVenta },
      order: { id_detalle_venta: 'ASC' },
    });

    for (const detalle of detallesActuales) {
      if (detalle.estado_detalle_venta !== false) {
        await this.aplicarMovimientoInventario(manager, detalle, 1);
      }
    }

    if (detallesActuales.length > 0) {
      await detalleRepository.delete({ id_venta: idVenta });
    }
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

  private async reemplazarPagosVenta(
    manager: EntityManager,
    idVenta: number,
    pagos: CreatePagoVentaDto[],
    totalVenta: number,
  ): Promise<DetalleMetodoPago[]> {
    await manager.getRepository(DetalleMetodoPago).delete({ id_venta: idVenta });
    return this.guardarPagos(manager, idVenta, pagos, totalVenta);
  }

  private async guardarPagos(
    manager: EntityManager,
    idVenta: number,
    pagos: CreatePagoVentaDto[],
    totalVenta: number,
  ): Promise<DetalleMetodoPago[]> {
    if (pagos.length === 0) {
      throw new BadRequestException('La venta debe incluir al menos un metodo de pago.');
    }

    const totalEsperado = this.redondearMoneda(totalVenta);
    const totalPagado = this.redondearMoneda(
      pagos.reduce(
        (total, pago) => total + Number(pago.cantidad_detalle_metodos_pago ?? 0),
        0,
      ),
    );

    if (totalPagado !== totalEsperado) {
      throw new BadRequestException(
        `El monto pagado (${totalPagado.toFixed(2)}) debe coincidir con el total de la venta (${totalEsperado.toFixed(2)}).`,
      );
    }

    const metodoPagoRepository = manager.getRepository(MetodoPago);
    const detalleMetodoPagoRepository = manager.getRepository(DetalleMetodoPago);
    const detallesPago: DetalleMetodoPago[] = [];

    for (const pago of pagos) {
      const metodoPago = await metodoPagoRepository.findOne({
        where: { id_metodo_pago: pago.id_metodo_pago },
      });
      if (!metodoPago) {
        throw new NotFoundException(
          `Metodo de pago con id ${pago.id_metodo_pago} no encontrado.`,
        );
      }
      if (metodoPago.estado_metodo_pago === false) {
        throw new BadRequestException(
          `El metodo de pago "${metodoPago.nombre_metodo_pago}" no esta activo.`,
        );
      }

      detallesPago.push(
        detalleMetodoPagoRepository.create({
          id_venta: idVenta,
          id_metodo_pago: pago.id_metodo_pago,
          cantidad_detalle_metodos_pago: this.redondearMoneda(
            Number(pago.cantidad_detalle_metodos_pago),
          ),
          estado_detalle_metodos_pago: true,
        }),
      );
    }

    return detalleMetodoPagoRepository.save(detallesPago);
  }

  private async validarPagosVenta(
    manager: EntityManager,
    idVenta: number,
    totalVenta: number,
  ): Promise<void> {
    const resultado = await manager
      .getRepository(DetalleMetodoPago)
      .createQueryBuilder('detalle')
      .select('COALESCE(SUM(detalle.cantidad_detalle_metodos_pago), 0)', 'total')
      .where('detalle.id_venta = :idVenta', { idVenta })
      .andWhere('detalle.estado_detalle_metodos_pago = :activo', { activo: true })
      .getRawOne<{ total: string }>();

    const totalPagado = this.redondearMoneda(Number(resultado?.total ?? 0));
    const totalEsperado = this.redondearMoneda(totalVenta);

    if (totalPagado !== totalEsperado) {
      throw new BadRequestException(
        `Los pagos registrados (${totalPagado.toFixed(2)}) deben coincidir con el total de la venta (${totalEsperado.toFixed(2)}).`,
      );
    }
  }

  private redondearMoneda(valor: number): number {
    return Math.round((valor + Number.EPSILON) * 100) / 100;
  }
}
