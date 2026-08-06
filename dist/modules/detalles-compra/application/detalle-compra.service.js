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
exports.DetalleCompraService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const base_service_1 = require("../../../common/base/base.service");
const compra_entity_1 = require("../../compras/domain/compra.entity");
const lote_entity_1 = require("../../lotes/domain/lote.entity");
const medicamento_entity_1 = require("../../medicamentos/domain/medicamento.entity");
const detalle_compra_entity_1 = require("../domain/detalle-compra.entity");
const detalle_compra_repository_1 = require("../infrastructure/detalle-compra.repository");
let DetalleCompraService = class DetalleCompraService extends base_service_1.BaseService {
    detalleCompraRepository;
    dataSource;
    constructor(detalleCompraRepository, dataSource) {
        super(detalleCompraRepository, 'DetalleCompra');
        this.detalleCompraRepository = detalleCompraRepository;
        this.dataSource = dataSource;
    }
    crear(crearDto) {
        return this.dataSource.transaction(async (manager) => {
            const detalle = await this.prepararDetalle(manager, crearDto, true);
            await this.aplicarMovimientoInventario(manager, detalle, 1);
            const guardado = await manager.getRepository(detalle_compra_entity_1.DetalleCompra).save(manager.getRepository(detalle_compra_entity_1.DetalleCompra).create(detalle));
            await this.recalcularTotalCompra(manager, guardado.id_compra);
            return guardado;
        });
    }
    actualizar(id, actualizarDto) {
        return this.dataSource.transaction(async (manager) => {
            const detalleRepository = manager.getRepository(detalle_compra_entity_1.DetalleCompra);
            const detalleActual = await detalleRepository.findOne({
                where: { id_detalle_compra: id },
            });
            if (!detalleActual) {
                throw new common_1.NotFoundException(`DetalleCompra con id ${id} no encontrado`);
            }
            if (detalleActual.estado_compra !== false) {
                await this.aplicarMovimientoInventario(manager, detalleActual, -1);
            }
            const datosActualizados = await this.prepararDetalle(manager, {
                ...detalleActual,
                ...actualizarDto,
            }, Object.prototype.hasOwnProperty.call(actualizarDto, 'subtotal_compra'));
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
    async eliminar(id) {
        await this.dataSource.transaction(async (manager) => {
            const detalleRepository = manager.getRepository(detalle_compra_entity_1.DetalleCompra);
            const detalle = await detalleRepository.findOne({
                where: { id_detalle_compra: id },
            });
            if (!detalle) {
                throw new common_1.NotFoundException(`DetalleCompra con id ${id} no encontrado`);
            }
            if (detalle.estado_compra !== false) {
                await this.aplicarMovimientoInventario(manager, detalle, -1);
            }
            await detalleRepository.delete(id);
            await this.recalcularTotalCompra(manager, detalle.id_compra);
        });
    }
    async prepararDetalle(manager, detalle, respetarSubtotalEnviado) {
        const compra = await manager.getRepository(compra_entity_1.Compra).findOne({
            where: { id_compra: detalle.id_compra },
        });
        if (!compra) {
            throw new common_1.NotFoundException(`Compra con id ${detalle.id_compra} no encontrada.`);
        }
        const medicamento = await manager.getRepository(medicamento_entity_1.Medicamento).findOne({
            where: { id_medicamento: detalle.id_medicamento },
        });
        if (!medicamento) {
            throw new common_1.NotFoundException(`Medicamento con id ${detalle.id_medicamento} no encontrado.`);
        }
        let precioUnitario = Number(medicamento.precio_mayorista ?? 0);
        if (detalle.id_lote) {
            const lote = await manager.getRepository(lote_entity_1.Lote).findOne({
                where: { id_lote: detalle.id_lote },
            });
            if (!lote) {
                throw new common_1.NotFoundException(`Lote con id ${detalle.id_lote} no encontrado.`);
            }
            if (lote.id_medicamento !== detalle.id_medicamento) {
                throw new common_1.BadRequestException(`El lote ${detalle.id_lote} no pertenece al medicamento seleccionado.`);
            }
            precioUnitario = Number(lote.precio_lote ?? precioUnitario);
        }
        const cantidad = Number(detalle.cantidad_compra ?? 0);
        const subtotal = respetarSubtotalEnviado &&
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
    async aplicarMovimientoInventario(manager, detalle, signo) {
        const cantidad = Number(detalle.cantidad_compra ?? 0) * signo;
        const medicamentoRepository = manager.getRepository(medicamento_entity_1.Medicamento);
        const medicamento = await medicamentoRepository.findOne({
            where: { id_medicamento: detalle.id_medicamento },
        });
        if (!medicamento) {
            throw new common_1.NotFoundException(`Medicamento con id ${detalle.id_medicamento} no encontrado.`);
        }
        const nuevaExistenciaMedicamento = Number(medicamento.existencia_total_medicamento ?? 0) + cantidad;
        if (nuevaExistenciaMedicamento < 0) {
            throw new common_1.BadRequestException(`No se puede revertir la compra porque dejaria stock negativo para "${medicamento.nombre_medicamento}".`);
        }
        medicamento.existencia_total_medicamento = nuevaExistenciaMedicamento;
        await medicamentoRepository.save(medicamento);
        if (detalle.id_lote) {
            const loteRepository = manager.getRepository(lote_entity_1.Lote);
            const lote = await loteRepository.findOne({
                where: { id_lote: detalle.id_lote },
            });
            if (!lote) {
                throw new common_1.NotFoundException(`Lote con id ${detalle.id_lote} no encontrado.`);
            }
            const nuevaExistenciaLote = Number(lote.existencia_lote ?? 0) + cantidad;
            if (nuevaExistenciaLote < 0) {
                throw new common_1.BadRequestException(`No se puede revertir la compra porque dejaria stock negativo en el lote ${detalle.id_lote}.`);
            }
            lote.existencia_lote = nuevaExistenciaLote;
            await loteRepository.save(lote);
        }
    }
    async recalcularTotalCompra(manager, idCompra) {
        const resultado = await manager
            .getRepository(detalle_compra_entity_1.DetalleCompra)
            .createQueryBuilder('detalle')
            .select('COALESCE(SUM(detalle.subtotal_compra), 0)', 'total')
            .where('detalle.id_compra = :idCompra', { idCompra })
            .andWhere('detalle.estado_compra = :activo', { activo: true })
            .getRawOne();
        await manager.getRepository(compra_entity_1.Compra).update(idCompra, {
            total_compra: this.redondearMoneda(Number(resultado?.total ?? 0)),
        });
    }
    redondearMoneda(valor) {
        return Math.round((valor + Number.EPSILON) * 100) / 100;
    }
};
exports.DetalleCompraService = DetalleCompraService;
exports.DetalleCompraService = DetalleCompraService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [detalle_compra_repository_1.DetalleCompraRepository,
        typeorm_1.DataSource])
], DetalleCompraService);
//# sourceMappingURL=detalle-compra.service.js.map