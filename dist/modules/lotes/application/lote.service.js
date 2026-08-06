"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LoteService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const base_service_1 = require("../../../common/base/base.service");
const medicamento_entity_1 = require("../../medicamentos/domain/medicamento.entity");
const lote_entity_1 = require("../domain/lote.entity");
const lote_repository_1 = require("../infrastructure/lote.repository");
let LoteService = class LoteService extends base_service_1.BaseService {
    loteRepository;
    dataSource;
    constructor(loteRepository, dataSource) {
        super(loteRepository, 'Lote');
        this.loteRepository = loteRepository;
        this.dataSource = dataSource;
    }
    async crear(crearDto) {
        this.validarFechaVencimiento(crearDto.fecha_vencimiento);
        return this.dataSource.transaction(async (manager) => {
            const lote = await manager.getRepository(lote_entity_1.Lote).save(manager.getRepository(lote_entity_1.Lote).create(crearDto));
            await this.aplicarCambioStockMedicamento(manager, lote.id_medicamento, Number(lote.existencia_lote ?? 0));
            return lote;
        });
    }
    async actualizar(id, actualizarDto) {
        if (actualizarDto.fecha_vencimiento) {
            this.validarFechaVencimiento(actualizarDto.fecha_vencimiento);
        }
        return this.dataSource.transaction(async (manager) => {
            const loteRepository = manager.getRepository(lote_entity_1.Lote);
            const loteActual = await loteRepository.findOne({ where: { id_lote: id } });
            if (!loteActual) {
                throw new common_1.NotFoundException(`Lote con id ${id} no encontrado`);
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
                await this.aplicarCambioStockMedicamento(manager, idMedicamentoNuevo, existenciaNueva - existenciaAnterior);
            }
            else {
                await this.aplicarCambioStockMedicamento(manager, idMedicamentoAnterior, -existenciaAnterior);
                await this.aplicarCambioStockMedicamento(manager, idMedicamentoNuevo, existenciaNueva);
            }
            return loteActualizado;
        });
    }
    async eliminar(id) {
        await this.dataSource.transaction(async (manager) => {
            const loteRepository = manager.getRepository(lote_entity_1.Lote);
            const lote = await loteRepository.findOne({ where: { id_lote: id } });
            if (!lote) {
                throw new common_1.NotFoundException(`Lote con id ${id} no encontrado`);
            }
            await this.aplicarCambioStockMedicamento(manager, lote.id_medicamento, -Number(lote.existencia_lote ?? 0));
            await loteRepository.delete(id);
        });
    }
    async aplicarCambioStockMedicamento(manager, idMedicamento, cambio) {
        const medicamentoRepository = manager.getRepository(medicamento_entity_1.Medicamento);
        const medicamento = await medicamentoRepository.findOne({
            where: { id_medicamento: idMedicamento },
        });
        if (!medicamento) {
            throw new common_1.NotFoundException(`Medicamento con id ${idMedicamento} no encontrado.`);
        }
        const nuevaExistencia = Number(medicamento.existencia_total_medicamento ?? 0) + cambio;
        if (nuevaExistencia < 0) {
            throw new common_1.BadRequestException(`La operacion dejaria stock negativo para "${medicamento.nombre_medicamento}".`);
        }
        medicamento.existencia_total_medicamento = nuevaExistencia;
        await medicamentoRepository.save(medicamento);
    }
    validarFechaVencimiento(fecha) {
        if (!fecha)
            return;
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);
        const fechaVencimiento = new Date(fecha);
        if (!Number.isNaN(fechaVencimiento.getTime()) && fechaVencimiento < hoy) {
            throw new common_1.BadRequestException('La fecha de vencimiento debe ser posterior o igual al dia de hoy');
        }
    }
};
exports.LoteService = LoteService;
exports.LoteService = LoteService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [lote_repository_1.LoteRepository,
        typeorm_1.DataSource])
], LoteService);
//# sourceMappingURL=lote.service.js.map