"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.VentasModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const detalle_metodo_pago_entity_1 = require("../detalles-metodos-pago/domain/detalle-metodo-pago.entity");
const detalle_venta_entity_1 = require("../detalles-venta/domain/detalle-venta.entity");
const detalle_venta_repository_1 = require("../detalles-venta/infrastructure/detalle-venta.repository");
const lote_entity_1 = require("../lotes/domain/lote.entity");
const medicamento_entity_1 = require("../medicamentos/domain/medicamento.entity");
const medicamento_repository_1 = require("../medicamentos/infrastructure/medicamento.repository");
const metodo_pago_entity_1 = require("../metodos-pago/domain/metodo-pago.entity");
const venta_service_1 = require("./application/venta.service");
const venta_entity_1 = require("./domain/venta.entity");
const venta_repository_1 = require("./infrastructure/venta.repository");
const venta_controller_1 = require("./presentation/venta.controller");
let VentasModule = class VentasModule {
};
exports.VentasModule = VentasModule;
exports.VentasModule = VentasModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                venta_entity_1.Venta,
                detalle_venta_entity_1.DetalleVenta,
                medicamento_entity_1.Medicamento,
                lote_entity_1.Lote,
                detalle_metodo_pago_entity_1.DetalleMetodoPago,
                metodo_pago_entity_1.MetodoPago,
            ]),
        ],
        controllers: [venta_controller_1.VentaController],
        providers: [venta_service_1.VentaService, venta_repository_1.VentaRepository, detalle_venta_repository_1.DetalleVentaRepository, medicamento_repository_1.MedicamentoRepository],
        exports: [venta_service_1.VentaService, venta_repository_1.VentaRepository],
    })
], VentasModule);
//# sourceMappingURL=ventas.module.js.map