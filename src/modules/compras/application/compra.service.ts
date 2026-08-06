import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';

import { BaseService } from '../../../common/base/base.service';
import { DetalleCompra } from '../../detalles-compra/domain/detalle-compra.entity';
import { Lote } from '../../lotes/domain/lote.entity';
import { Medicamento } from '../../medicamentos/domain/medicamento.entity';
import { Compra } from '../domain/compra.entity';
import { CompraRepository } from '../infrastructure/compra.repository';
import { CreateCompraDto } from './dto/create-compra.dto';
import { UpdateCompraDto } from './dto/update-compra.dto';

@Injectable()
export class CompraService extends BaseService<
  Compra,
  CreateCompraDto,
  UpdateCompraDto
> {
  constructor(
    private readonly compraRepository: CompraRepository,
    private readonly dataSource: DataSource,
  ) {
    super(compraRepository, 'Compra');
  }

  crear(crearDto: CreateCompraDto): Promise<Compra> {
    const { total_compra: _totalIgnorado, ...datosCompra } = crearDto;
    return this.compraRepository.crear({
      ...datosCompra,
      total_compra: 0,
    });
  }

  actualizar(id: number, actualizarDto: UpdateCompraDto): Promise<Compra> {
    const { total_compra: _totalIgnorado, ...datosCompra } = actualizarDto;
    return super.actualizar(id, datosCompra as UpdateCompraDto);
  }

  async eliminar(id: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const compraRepository = manager.getRepository(Compra);
      const compra = await compraRepository.findOne({ where: { id_compra: id } });
      if (!compra) {
        throw new NotFoundException(`Compra con id ${id} no encontrado`);
      }

      const detalleRepository = manager.getRepository(DetalleCompra);
      const detalles = await detalleRepository.find({
        where: { id_compra: id },
        order: { id_detalle_compra: 'ASC' },
      });

      for (const detalle of detalles) {
        if (detalle.estado_compra !== false) {
          await this.aplicarMovimientoInventario(manager, detalle, -1);
        }
      }

      if (detalles.length > 0) {
        await detalleRepository.delete({ id_compra: id });
      }
      await compraRepository.delete(id);
    });
  }

  private async aplicarMovimientoInventario(
    manager: EntityManager,
    detalle: DetalleCompra,
    signo: 1 | -1,
  ): Promise<void> {
    const cantidad = Number(detalle.cantidad_compra ?? 0) * signo;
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
        `No se puede eliminar la compra porque dejaria stock negativo para "${medicamento.nombre_medicamento}".`,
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
          `No se puede eliminar la compra porque dejaria stock negativo en el lote ${detalle.id_lote}.`,
        );
      }
      lote.existencia_lote = nuevaExistenciaLote;
      await loteRepository.save(lote);
    }
  }
}
