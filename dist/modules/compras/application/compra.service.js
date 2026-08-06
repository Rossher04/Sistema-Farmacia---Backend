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
exports.CompraService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const base_service_1 = require("../../../common/base/base.service");
const detalle_compra_entity_1 = require("../../detalles-compra/domain/detalle-compra.entity");
const lote_entity_1 = require("../../lotes/domain/lote.entity");
const medicamento_entity_1 = require("../../medicamentos/domain/medicamento.entity");
const compra_entity_1 = require("../domain/compra.entity");
const compra_repository_1 = require("../infrastructure/compra.repository");
let CompraService = class CompraService extends base_service_1.BaseService {
    compraRepository;
    dataSource;
    constructor(compraRepository, dataSource) {
        super(compraRepository, 'Compra');
        this.compraRepository = compraRepository;
        this.dataSource = dataSource;
    }
    crear(crearDto) {
        const { total_compra: _totalIgnorado, ...datosCompra } = crearDto;
        return this.compraRepository.crear({
            ...datosCompra,
            total_compra: 0,
        });
    }
    actualizar(id, actualizarDto) {
        const { total_compra: _totalIgnorado, ...datosCompra } = actualizarDto;
        return super.actualizar(id, datosCompra);
    }
    async eliminar(id) {
        await this.dataSource.transaction(async (manager) => {
            const compraRepository = manager.getRepository(compra_entity_1.Compra);
            const compra = await compraRepository.findOne({ where: { id_compra: id } });
            if (!compra) {
                throw new common_1.NotFoundException(`Compra con id ${id} no encontrado`);
            }
            const detalleRepository = manager.getRepository(detalle_compra_entity_1.DetalleCompra);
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
    async aplicarMovimientoInventario(manager, detalle, signo) {
        const cantidad = Number(detalle.cantidad_compra ?? 0) * signo;
        const medicamentoRepository = manager.getRepository(medicamento_entity_1.Medicamento);
        const loteRepository = manager.getRepository(lote_entity_1.Lote);
        const medicamento = await medicamentoRepository.findOne({
            where: { id_medicamento: detalle.id_medicamento },
        });
        if (!medicamento) {
            throw new common_1.NotFoundException(`Medicamento con id ${detalle.id_medicamento} no encontrado.`);
        }
        const nuevaExistenciaMedicamento = Number(medicamento.existencia_total_medicamento ?? 0) + cantidad;
        if (nuevaExistenciaMedicamento < 0) {
            throw new common_1.BadRequestException(`No se puede eliminar la compra porque dejaria stock negativo para "${medicamento.nombre_medicamento}".`);
        }
        medicamento.existencia_total_medicamento = nuevaExistenciaMedicamento;
        await medicamentoRepository.save(medicamento);
        if (detalle.id_lote) {
            const lote = await loteRepository.findOne({
                where: { id_lote: detalle.id_lote },
            });
            if (!lote) {
                throw new common_1.NotFoundException(`Lote con id ${detalle.id_lote} no encontrado.`);
            }
            const nuevaExistenciaLote = Number(lote.existencia_lote ?? 0) + cantidad;
            if (nuevaExistenciaLote < 0) {
                throw new common_1.BadRequestException(`No se puede eliminar la compra porque dejaria stock negativo en el lote ${detalle.id_lote}.`);
            }
            lote.existencia_lote = nuevaExistenciaLote;
            await loteRepository.save(lote);
        }
    }
};
exports.CompraService = CompraService;
exports.CompraService = CompraService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [compra_repository_1.CompraRepository,
        typeorm_1.DataSource])
], CompraService);
//# sourceMappingURL=compra.service.js.map