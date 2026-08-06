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
exports.VentaService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const base_service_1 = require("../../../common/base/base.service");
const detalle_metodo_pago_entity_1 = require("../../detalles-metodos-pago/domain/detalle-metodo-pago.entity");
const detalle_venta_entity_1 = require("../../detalles-venta/domain/detalle-venta.entity");
const lote_entity_1 = require("../../lotes/domain/lote.entity");
const medicamento_entity_1 = require("../../medicamentos/domain/medicamento.entity");
const metodo_pago_entity_1 = require("../../metodos-pago/domain/metodo-pago.entity");
const venta_entity_1 = require("../domain/venta.entity");
const venta_repository_1 = require("../infrastructure/venta.repository");
let VentaService = class VentaService extends base_service_1.BaseService {
    ventaRepository;
    dataSource;
    constructor(ventaRepository, dataSource) {
        super(ventaRepository, 'Venta');
        this.ventaRepository = ventaRepository;
        this.dataSource = dataSource;
    }
    async crear(crearDto) {
        const { detalles = [], pagos = [], total_venta: _totalIgnorado, ...datosVenta } = crearDto;
        if (detalles.length === 0) {
            throw new common_1.BadRequestException('La venta debe incluir al menos un detalle.');
        }
        if (pagos.length === 0) {
            throw new common_1.BadRequestException('La venta debe incluir al menos un metodo de pago.');
        }
        return this.dataSource.transaction(async (manager) => {
            const detallesCalculados = await this.calcularDetalles(manager, detalles);
            const totalVenta = this.redondearMoneda(detallesCalculados.reduce((total, detalle) => total + detalle.subtotal_detalle_venta, 0));
            const venta = await manager.getRepository(venta_entity_1.Venta).save(manager.getRepository(venta_entity_1.Venta).create({
                ...datosVenta,
                total_venta: totalVenta,
            }));
            const detallesGuardados = await manager.getRepository(detalle_venta_entity_1.DetalleVenta).save(detallesCalculados.map((detalle) => manager.getRepository(detalle_venta_entity_1.DetalleVenta).create({
                ...detalle,
                id_venta: venta.id_venta,
                estado_detalle_venta: true,
            })));
            const pagosGuardados = await this.guardarPagos(manager, venta.id_venta, pagos, totalVenta);
            venta.detalles = detallesGuardados;
            venta.pagos = pagosGuardados;
            return venta;
        });
    }
    async actualizar(id, actualizarDto) {
        const { detalles, pagos, total_venta: _totalIgnorado, ...datosVenta } = actualizarDto;
        return this.dataSource.transaction(async (manager) => {
            const ventaRepository = manager.getRepository(venta_entity_1.Venta);
            const venta = await ventaRepository.findOne({ where: { id_venta: id } });
            if (!venta) {
                throw new common_1.NotFoundException(`Venta con id ${id} no encontrado`);
            }
            let totalVenta = Number(venta.total_venta ?? 0);
            if (detalles !== undefined) {
                if (detalles.length === 0) {
                    throw new common_1.BadRequestException('La venta debe incluir al menos un detalle.');
                }
                await this.revertirDetallesVenta(manager, id);
                const detallesCalculados = await this.calcularDetalles(manager, detalles);
                totalVenta = this.redondearMoneda(detallesCalculados.reduce((total, detalle) => total + detalle.subtotal_detalle_venta, 0));
                await manager.getRepository(detalle_venta_entity_1.DetalleVenta).save(detallesCalculados.map((detalle) => manager.getRepository(detalle_venta_entity_1.DetalleVenta).create({
                    ...detalle,
                    id_venta: id,
                    estado_detalle_venta: true,
                })));
            }
            const ventaActualizada = await ventaRepository.save({
                ...venta,
                ...datosVenta,
                total_venta: totalVenta,
            });
            if (pagos !== undefined) {
                await this.reemplazarPagosVenta(manager, id, pagos, totalVenta);
            }
            else if (detalles !== undefined) {
                await this.validarPagosVenta(manager, id, totalVenta);
            }
            return ventaActualizada;
        });
    }
    async eliminar(id) {
        await this.dataSource.transaction(async (manager) => {
            const ventaRepository = manager.getRepository(venta_entity_1.Venta);
            const venta = await ventaRepository.findOne({ where: { id_venta: id } });
            if (!venta) {
                throw new common_1.NotFoundException(`Venta con id ${id} no encontrado`);
            }
            await this.revertirDetallesVenta(manager, id);
            await manager.getRepository(detalle_metodo_pago_entity_1.DetalleMetodoPago).delete({ id_venta: id });
            await ventaRepository.delete(id);
        });
    }
    async calcularDetalles(manager, detalles) {
        const detallesCalculados = [];
        for (const detalle of detalles) {
            const cantidad = Number(detalle.cantidad_detalle_venta);
            await this.validarYAplicarSalidaInventario(manager, detalle.id_medicamento, detalle.id_lote, cantidad);
            const medicamento = await manager.getRepository(medicamento_entity_1.Medicamento).findOne({
                where: { id_medicamento: detalle.id_medicamento },
            });
            if (!medicamento) {
                throw new common_1.NotFoundException(`Medicamento con id ${detalle.id_medicamento} no encontrado.`);
            }
            detallesCalculados.push({
                id_medicamento: detalle.id_medicamento,
                id_lote: detalle.id_lote,
                cantidad_detalle_venta: cantidad,
                subtotal_detalle_venta: this.redondearMoneda(Number(medicamento.precio_venta ?? 0) * cantidad),
            });
        }
        return detallesCalculados;
    }
    async validarYAplicarSalidaInventario(manager, idMedicamento, idLote, cantidad) {
        const medicamentoRepository = manager.getRepository(medicamento_entity_1.Medicamento);
        const loteRepository = manager.getRepository(lote_entity_1.Lote);
        const medicamento = await medicamentoRepository.findOne({
            where: { id_medicamento: idMedicamento },
        });
        if (!medicamento) {
            throw new common_1.NotFoundException(`Medicamento con id ${idMedicamento} no encontrado.`);
        }
        if (!medicamento.estado_medicamento) {
            throw new common_1.BadRequestException(`El medicamento "${medicamento.nombre_medicamento}" no esta activo.`);
        }
        const existenciaMedicamento = Number(medicamento.existencia_total_medicamento ?? 0);
        if (existenciaMedicamento < cantidad) {
            throw new common_1.BadRequestException(`Stock insuficiente para "${medicamento.nombre_medicamento}". Disponible: ${existenciaMedicamento}.`);
        }
        if (idLote) {
            const lote = await loteRepository.findOne({ where: { id_lote: idLote } });
            if (!lote) {
                throw new common_1.NotFoundException(`Lote con id ${idLote} no encontrado.`);
            }
            if (lote.id_medicamento !== idMedicamento) {
                throw new common_1.BadRequestException(`El lote ${idLote} no pertenece al medicamento seleccionado.`);
            }
            const existenciaLote = Number(lote.existencia_lote ?? 0);
            if (existenciaLote < cantidad) {
                throw new common_1.BadRequestException(`Stock insuficiente en el lote ${idLote}. Disponible: ${existenciaLote}.`);
            }
            lote.existencia_lote = existenciaLote - cantidad;
            await loteRepository.save(lote);
        }
        medicamento.existencia_total_medicamento = existenciaMedicamento - cantidad;
        await medicamentoRepository.save(medicamento);
    }
    async revertirDetallesVenta(manager, idVenta) {
        const detalleRepository = manager.getRepository(detalle_venta_entity_1.DetalleVenta);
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
    async reemplazarPagosVenta(manager, idVenta, pagos, totalVenta) {
        await manager.getRepository(detalle_metodo_pago_entity_1.DetalleMetodoPago).delete({ id_venta: idVenta });
        return this.guardarPagos(manager, idVenta, pagos, totalVenta);
    }
    async guardarPagos(manager, idVenta, pagos, totalVenta) {
        if (pagos.length === 0) {
            throw new common_1.BadRequestException('La venta debe incluir al menos un metodo de pago.');
        }
        const totalEsperado = this.redondearMoneda(totalVenta);
        const totalPagado = this.redondearMoneda(pagos.reduce((total, pago) => total + Number(pago.cantidad_detalle_metodos_pago ?? 0), 0));
        if (totalPagado !== totalEsperado) {
            throw new common_1.BadRequestException(`El monto pagado (${totalPagado.toFixed(2)}) debe coincidir con el total de la venta (${totalEsperado.toFixed(2)}).`);
        }
        const metodoPagoRepository = manager.getRepository(metodo_pago_entity_1.MetodoPago);
        const detalleMetodoPagoRepository = manager.getRepository(detalle_metodo_pago_entity_1.DetalleMetodoPago);
        const detallesPago = [];
        for (const pago of pagos) {
            const metodoPago = await metodoPagoRepository.findOne({
                where: { id_metodo_pago: pago.id_metodo_pago },
            });
            if (!metodoPago) {
                throw new common_1.NotFoundException(`Metodo de pago con id ${pago.id_metodo_pago} no encontrado.`);
            }
            if (metodoPago.estado_metodo_pago === false) {
                throw new common_1.BadRequestException(`El metodo de pago "${metodoPago.nombre_metodo_pago}" no esta activo.`);
            }
            detallesPago.push(detalleMetodoPagoRepository.create({
                id_venta: idVenta,
                id_metodo_pago: pago.id_metodo_pago,
                cantidad_detalle_metodos_pago: this.redondearMoneda(Number(pago.cantidad_detalle_metodos_pago)),
                estado_detalle_metodos_pago: true,
            }));
        }
        return detalleMetodoPagoRepository.save(detallesPago);
    }
    async validarPagosVenta(manager, idVenta, totalVenta) {
        const resultado = await manager
            .getRepository(detalle_metodo_pago_entity_1.DetalleMetodoPago)
            .createQueryBuilder('detalle')
            .select('COALESCE(SUM(detalle.cantidad_detalle_metodos_pago), 0)', 'total')
            .where('detalle.id_venta = :idVenta', { idVenta })
            .andWhere('detalle.estado_detalle_metodos_pago = :activo', { activo: true })
            .getRawOne();
        const totalPagado = this.redondearMoneda(Number(resultado?.total ?? 0));
        const totalEsperado = this.redondearMoneda(totalVenta);
        if (totalPagado !== totalEsperado) {
            throw new common_1.BadRequestException(`Los pagos registrados (${totalPagado.toFixed(2)}) deben coincidir con el total de la venta (${totalEsperado.toFixed(2)}).`);
        }
    }
    redondearMoneda(valor) {
        return Math.round((valor + Number.EPSILON) * 100) / 100;
    }
};
exports.VentaService = VentaService;
exports.VentaService = VentaService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [venta_repository_1.VentaRepository,
        typeorm_1.DataSource])
], VentaService);
//# sourceMappingURL=venta.service.js.map