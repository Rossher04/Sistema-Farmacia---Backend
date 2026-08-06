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
exports.CreateLoteDto = void 0;
const class_validator_1 = require("class-validator");
class CreateLoteDto {
    id_medicamento;
    fecha_vencimiento;
    fecha_produccion;
    precio_lote;
    estado_lote;
    existencia_lote;
    validarFechaVencimiento() {
        if (!this.fecha_vencimiento)
            return;
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);
        const fechaVencimiento = new Date(this.fecha_vencimiento);
        if (!Number.isNaN(fechaVencimiento.getTime()) && fechaVencimiento < hoy) {
            throw new Error('La fecha de vencimiento debe ser posterior o igual al día de hoy');
        }
    }
}
exports.CreateLoteDto = CreateLoteDto;
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], CreateLoteDto.prototype, "id_medicamento", void 0);
__decorate([
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreateLoteDto.prototype, "fecha_vencimiento", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreateLoteDto.prototype, "fecha_produccion", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreateLoteDto.prototype, "precio_lote", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreateLoteDto.prototype, "estado_lote", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreateLoteDto.prototype, "existencia_lote", void 0);
__decorate([
    (0, class_validator_1.ValidateIf)((o) => o.fecha_vencimiento !== undefined),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], CreateLoteDto.prototype, "validarFechaVencimiento", null);
//# sourceMappingURL=create-lote.dto.js.map