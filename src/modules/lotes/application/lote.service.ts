import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';

import { BaseService } from '../../../common/base/base.service';
import { Medicamento } from '../../medicamentos/domain/medicamento.entity';
import { Lote } from '../domain/lote.entity';
import { LoteRepository } from '../infrastructure/lote.repository';
import { CreateLoteDto } from './dto/create-lote.dto';
import { UpdateLoteDto } from './dto/update-lote.dto';

@Injectable()
export class LoteService extends BaseService<Lote, CreateLoteDto, UpdateLoteDto> {
  constructor(
    private readonly loteRepository: LoteRepository,
    private readonly dataSource: DataSource,
  ) {
    super(loteRepository, 'Lote');
  }

  async crear(crearDto: CreateLoteDto): Promise<Lote> {
    this.validarFechaVencimiento(crearDto.fecha_vencimiento);

    return this.dataSource.transaction(async (manager) => {
      const lote = await manager.getRepository(Lote).save(
        manager.getRepository(Lote).create(crearDto),
      );
      await this.aplicarCambioStockMedicamento(
        manager,
        lote.id_medicamento,
        Number(lote.existencia_lote ?? 0),
      );
      return lote;
    });
  }

  async actualizar(id: number, actualizarDto: UpdateLoteDto): Promise<Lote> {
    if (actualizarDto.fecha_vencimiento) {
      this.validarFechaVencimiento(actualizarDto.fecha_vencimiento);
    }

    return this.dataSource.transaction(async (manager) => {
      const loteRepository = manager.getRepository(Lote);
      const loteActual = await loteRepository.findOne({ where: { id_lote: id } });
      if (!loteActual) {
        throw new NotFoundException(`Lote con id ${id} no encontrado`);
      }

      const idMedicamentoAnterior = loteActual.id_medicamento;
      const existenciaAnterior = Number(loteActual.existencia_lote ?? 0);
      const loteActualizado = await loteRepository.save({
        ...loteActual,
        ...actualizarDto,
      });
      const idMedicamentoNuevo = loteActualizado.id_medicamento;
      const existenciaNueva = Number(loteActualizado.existencia_lote ?? 0);

      if (idMedicamentoAnterior === idMedicamentoNuevo) {
        await this.aplicarCambioStockMedicamento(
          manager,
          idMedicamentoNuevo,
          existenciaNueva - existenciaAnterior,
        );
      } else {
        await this.aplicarCambioStockMedicamento(
          manager,
          idMedicamentoAnterior,
          -existenciaAnterior,
        );
        await this.aplicarCambioStockMedicamento(
          manager,
          idMedicamentoNuevo,
          existenciaNueva,
        );
      }

      return loteActualizado;
    });
  }

  async eliminar(id: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const loteRepository = manager.getRepository(Lote);
      const lote = await loteRepository.findOne({ where: { id_lote: id } });
      if (!lote) {
        throw new NotFoundException(`Lote con id ${id} no encontrado`);
      }

      await this.aplicarCambioStockMedicamento(
        manager,
        lote.id_medicamento,
        -Number(lote.existencia_lote ?? 0),
      );
      await loteRepository.delete(id);
    });
  }

  private async aplicarCambioStockMedicamento(
    manager: EntityManager,
    idMedicamento: number,
    cambio: number,
  ): Promise<void> {
    const medicamentoRepository = manager.getRepository(Medicamento);
    const medicamento = await medicamentoRepository.findOne({
      where: { id_medicamento: idMedicamento },
    });
    if (!medicamento) {
      throw new NotFoundException(`Medicamento con id ${idMedicamento} no encontrado.`);
    }

    const nuevaExistencia =
      Number(medicamento.existencia_total_medicamento ?? 0) + cambio;
    if (nuevaExistencia < 0) {
      throw new BadRequestException(
        `La operacion dejaria stock negativo para "${medicamento.nombre_medicamento}".`,
      );
    }

    medicamento.existencia_total_medicamento = nuevaExistencia;
    await medicamentoRepository.save(medicamento);
  }

  private validarFechaVencimiento(fecha?: string): void {
    if (!fecha) return;

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const fechaVencimiento = new Date(fecha);
    if (!Number.isNaN(fechaVencimiento.getTime()) && fechaVencimiento < hoy) {
      throw new BadRequestException(
        'La fecha de vencimiento debe ser posterior o igual al dia de hoy',
      );
    }
  }
}
