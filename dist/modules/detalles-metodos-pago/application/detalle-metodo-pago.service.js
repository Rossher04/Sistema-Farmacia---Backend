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
exports.DetalleMetodoPagoService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const base_service_1 = require("../../../common/base/base.service");
const metodo_pago_entity_1 = require("../../metodos-pago/domain/metodo-pago.entity");
const venta_entity_1 = require("../../ventas/domain/venta.entity");
const detalle_metodo_pago_entity_1 = require("../domain/detalle-metodo-pago.entity");
const detalle_metodo_pago_repository_1 = require("../infrastructure/detalle-metodo-pago.repository");
let DetalleMetodoPagoService = class DetalleMetodoPagoService extends base_service_1.BaseService {
    detalleMetodoPagoRepository;
    dataSource;
    constructor(detalleMetodoPagoRepository, dataSource) {
        super(detalleMetodoPagoRepository, 'DetalleMetodoPago');
        this.detalleMetodoPagoRepository = detalleMetodoPagoRepository;
        this.dataSource = dataSource;
    }
    crear(crearDto) {
        return this.dataSource.transaction(async (manager) => {
            await this.validarVentaYMetodo(manager, crearDto.id_venta, crearDto.id_metodo_pago);
            const detalle = await manager.getRepository(detalle_metodo_pago_entity_1.DetalleMetodoPago).save(manager.getRepository(detalle_metodo_pago_entity_1.DetalleMetodoPago).create({
                ...crearDto,
                cantidad_detalle_metodos_pago: this.redondearMoneda(Number(crearDto.cantidad_detalle_metodos_pago ?? 0)),
                estado_detalle_metodos_pago: crearDto.estado_detalle_metodos_pago ?? true,
            }));
            await this.validarTotalPagado(manager, detalle.id_venta);
            return detalle;
        });
    }
    actualizar(id, actualizarDto) {
        return this.dataSource.transaction(async (manager) => {
            const detalleRepository = manager.getRepository(detalle_metodo_pago_entity_1.DetalleMetodoPago);
            const detalleActual = await detalleRepository.findOne({
                where: { id_detalle_metodos_pago: id },
            });
            if (!detalleActual) {
                throw new common_1.NotFoundException(`DetalleMetodoPago con id ${id} no encontrado`);
            }
            const detalleActualizado = {
                ...detalleActual,
                ...actualizarDto,
            };
            await this.validarVentaYMetodo(manager, detalleActualizado.id_venta, detalleActualizado.id_metodo_pago);
            detalleActualizado.cantidad_detalle_metodos_pago = this.redondearMoneda(Number(detalleActualizado.cantidad_detalle_metodos_pago ?? 0));
            const guardado = await detalleRepository.save(detalleActualizado);
            await this.validarTotalPagado(manager, detalleActual.id_venta);
            if (detalleActual.id_venta !== guardado.id_venta) {
                await this.validarTotalPagado(manager, guardado.id_venta);
            }
            return guardado;
        });
    }
    async eliminar(id) {
        await this.dataSource.transaction(async (manager) => {
            const detalleRepository = manager.getRepository(detalle_metodo_pago_entity_1.DetalleMetodoPago);
            const detalle = await detalleRepository.findOne({
                where: { id_detalle_metodos_pago: id },
            });
            if (!detalle) {
                throw new common_1.NotFoundException(`DetalleMetodoPago con id ${id} no encontrado`);
            }
            await detalleRepository.delete(id);
            await this.validarTotalPagado(manager, detalle.id_venta);
        });
    }
    async validarVentaYMetodo(manager, idVenta, idMetodoPago) {
        const venta = await manager.getRepository(venta_entity_1.Venta).findOne({
            where: { id_venta: idVenta },
        });
        if (!venta) {
            throw new common_1.NotFoundException(`Venta con id ${idVenta} no encontrada.`);
        }
        const metodoPago = await manager.getRepository(metodo_pago_entity_1.MetodoPago).findOne({
            where: { id_metodo_pago: idMetodoPago },
        });
        if (!metodoPago) {
            throw new common_1.NotFoundException(`Metodo de pago con id ${idMetodoPago} no encontrado.`);
        }
        if (metodoPago.estado_metodo_pago === false) {
            throw new common_1.BadRequestException(`El metodo de pago "${metodoPago.nombre_metodo_pago}" no esta activo.`);
        }
        return venta;
    }
    async validarTotalPagado(manager, idVenta) {
        const venta = await manager.getRepository(venta_entity_1.Venta).findOne({
            where: { id_venta: idVenta },
        });
        if (!venta) {
            throw new common_1.NotFoundException(`Venta con id ${idVenta} no encontrada.`);
        }
        const resultado = await manager
            .getRepository(detalle_metodo_pago_entity_1.DetalleMetodoPago)
            .createQueryBuilder('detalle')
            .select('COALESCE(SUM(detalle.cantidad_detalle_metodos_pago), 0)', 'total')
            .where('detalle.id_venta = :idVenta', { idVenta })
            .andWhere('detalle.estado_detalle_metodos_pago = :activo', { activo: true })
            .getRawOne();
        const totalPagado = this.redondearMoneda(Number(resultado?.total ?? 0));
        const totalVenta = this.redondearMoneda(Number(venta.total_venta ?? 0));
        if (totalPagado !== totalVenta) {
            throw new common_1.BadRequestException(`El monto pagado (${totalPagado.toFixed(2)}) debe coincidir con el total de la venta (${totalVenta.toFixed(2)}).`);
        }
    }
    redondearMoneda(valor) {
        return Math.round((valor + Number.EPSILON) * 100) / 100;
    }
};
exports.DetalleMetodoPagoService = DetalleMetodoPagoService;
exports.DetalleMetodoPagoService = DetalleMetodoPagoService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [detalle_metodo_pago_repository_1.DetalleMetodoPagoRepository,
        typeorm_1.DataSource])
], DetalleMetodoPagoService);
//# sourceMappingURL=detalle-metodo-pago.service.js.map