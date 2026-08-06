import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Medicamento } from '../medicamentos/domain/medicamento.entity';
import { MedicamentoRepository } from '../medicamentos/infrastructure/medicamento.repository';
import { LoteService } from './application/lote.service';
import { Lote } from './domain/lote.entity';
import { LoteRepository } from './infrastructure/lote.repository';
import { LoteController } from './presentation/lote.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Lote, Medicamento])],
  controllers: [LoteController],
  providers: [LoteService, LoteRepository, MedicamentoRepository],
  exports: [LoteService, LoteRepository],
})
export class LotesModule {}
