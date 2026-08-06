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
exports.DetalleVentaService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const base_service_1 = require("../../../common/base/base.service");
const detalle_metodo_pago_entity_1 = require("../../detalles-metodos-pago/domain/detalle-metodo-pago.entity");
const lote_entity_1 = require("../../lotes/domain/lote.entity");
const medicamento_entity_1 = require("../../medicamentos/domain/medicamento.entity");
const venta_entity_1 = require("../../ventas/domain/venta.entity");
const detalle_venta_entity_1 = require("../domain/detalle-venta.entity");
const detalle_venta_repository_1 = require("../infrastructure/detalle-venta.repository");
let DetalleVentaService = class DetalleVentaService extends base_service_1.BaseService {
    detalleVentaRepository;
    dataSource;
    constructor(detalleVentaRepository, dataSource) {
        super(detalleVentaRepository, 'DetalleVenta');
        this.detalleVentaRepository = detalleVentaRepository;
        this.dataSource = dataSource;
    }
    crear(crearDto) {
        return this.crearVarios([crearDto]).then((detalles) => detalles[0]);
    }
    crearVarios(crearDtos) {
        return this.dataSource.transaction((manager) => this.guardarDetallesCalculados(manager, crearDtos));
    }
    actualizar(id, actualizarDto) {
        return this.dataSource.transaction(async (manager) => {
            const detalleRepository = manager.getRepository(detalle_venta_entity_1.DetalleVenta);
            const detalleActual = await detalleRepository.findOne({
                where: { id_detalle_venta: id },
            });
            if (!detalleActual) {
                throw new common_1.NotFoundException(`DetalleVenta con id ${id} no encontrado`);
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
    async eliminar(id) {
        await this.dataSource.transaction(async (manager) => {
            const detalleRepository = manager.getRepository(detalle_venta_entity_1.DetalleVenta);
            const detalle = await detalleRepository.findOne({
                where: { id_detalle_venta: id },
            });
            if (!detalle) {
                throw new common_1.NotFoundException(`DetalleVenta con id ${id} no encontrado`);
            }
            if (detalle.estado_detalle_venta !== false) {
                await this.aplicarMovimientoInventario(manager, detalle, 1);
            }
            await detalleRepository.delete(id);
            await this.recalcularYValidarVenta(manager, detalle.id_venta);
        });
    }
    async guardarDetallesCalculados(manager, detalles) {
        if (detalles.length === 0) {
            throw new common_1.BadRequestException('Debe enviar al menos un detalle de venta.');
        }
        const detalleRepository = manager.getRepository(detalle_venta_entity_1.DetalleVenta);
        const ventasAActualizar = new Set();
        const detallesParaGuardar = [];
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
    async prepararDetalle(manager, detalle) {
        const venta = await manager.getRepository(venta_entity_1.Venta).findOne({
            where: { id_venta: detalle.id_venta },
        });
        if (!venta) {
            throw new common_1.NotFoundException(`Venta con id ${detalle.id_venta} no encontrada.`);
        }
        const medicamento = await manager.getRepository(medicamento_entity_1.Medicamento).findOne({
            where: { id_medicamento: detalle.id_medicamento },
        });
        if (!medicamento) {
            throw new common_1.NotFoundException(`Medicamento con id ${detalle.id_medicamento} no encontrado.`);
        }
        if (medicamento.estado_medicamento === false) {
            throw new common_1.BadRequestException(`El medicamento "${medicamento.nombre_medicamento}" no esta activo.`);
        }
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
        }
        const cantidad = Number(detalle.cantidad_detalle_venta ?? 0);
        return {
            id_venta: detalle.id_venta,
            id_medicamento: detalle.id_medicamento,
            id_lote: detalle.id_lote,
            cantidad_detalle_venta: cantidad,
            subtotal_detalle_venta: this.redondearMoneda(Number(medicamento.precio_venta ?? 0) * cantidad),
            estado_detalle_venta: detalle.estado_detalle_venta ?? true,
        };
    }
    async aplicarMovimientoInventario(manager, detalle, signo) {
        const cantidad = Number(detalle.cantidad_detalle_venta ?? 0) * signo;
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
            throw new common_1.BadRequestException(`Stock insuficiente para "${medicamento.nombre_medicamento}". Disponible: ${medicamento.existencia_total_medicamento ?? 0}.`);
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
                throw new common_1.BadRequestException(`Stock insuficiente en el lote ${detalle.id_lote}. Disponible: ${lote.existencia_lote ?? 0}.`);
            }
            lote.existencia_lote = nuevaExistenciaLote;
            await loteRepository.save(lote);
        }
    }
    async recalcularYValidarVenta(manager, idVenta) {
        const resultadoTotal = await manager
            .getRepository(detalle_venta_entity_1.DetalleVenta)
            .createQueryBuilder('detalle')
            .select('COALESCE(SUM(detalle.subtotal_detalle_venta), 0)', 'total')
            .where('detalle.id_venta = :idVenta', { idVenta })
            .andWhere('detalle.estado_detalle_venta = :activo', { activo: true })
            .getRawOne();
        const totalVenta = this.redondearMoneda(Number(resultadoTotal?.total ?? 0));
        await manager.getRepository(venta_entity_1.Venta).update(idVenta, { total_venta: totalVenta });
        const resultadoPagos = await manager
            .getRepository(detalle_metodo_pago_entity_1.DetalleMetodoPago)
            .createQueryBuilder('detalle')
            .select('COALESCE(SUM(detalle.cantidad_detalle_metodos_pago), 0)', 'total')
            .where('detalle.id_venta = :idVenta', { idVenta })
            .andWhere('detalle.estado_detalle_metodos_pago = :activo', { activo: true })
            .getRawOne();
        const totalPagado = this.redondearMoneda(Number(resultadoPagos?.total ?? 0));
        if (totalPagado !== totalVenta) {
            throw new common_1.BadRequestException(`Los pagos registrados (${totalPagado.toFixed(2)}) deben coincidir con el total de la venta (${totalVenta.toFixed(2)}).`);
        }
    }
    redondearMoneda(valor) {
        return Math.round((valor + Number.EPSILON) * 100) / 100;
    }
};
exports.DetalleVentaService = DetalleVentaService;
exports.DetalleVentaService = DetalleVentaService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [detalle_venta_repository_1.DetalleVentaRepository,
        typeorm_1.DataSource])
], DetalleVentaService);
//# sourceMappingURL=detalle-venta.service.js.map