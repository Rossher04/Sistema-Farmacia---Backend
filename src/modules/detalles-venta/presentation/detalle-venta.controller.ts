import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { PaginacionDto } from '../../../common/dto/paginacion.dto';
import { DetalleVentaService } from '../application/detalle-venta.service';
import {
  CreateDetalleVentaDto,
  CreateDetallesVentaLoteDto,
} from '../application/dto/create-detalle-venta.dto';
import { UpdateDetalleVentaDto } from '../application/dto/update-detalle-venta.dto';

@Controller('detalles-venta')
export class DetalleVentaController {
  constructor(private readonly detalleVentaService: DetalleVentaService) {}

  @Post()
  crear(@Body() createDto: CreateDetalleVentaDto) {
    return this.detalleVentaService.crear(createDto);
  }

  @Post('lote')
  crearLote(@Body() createDto: CreateDetallesVentaLoteDto) {
    return this.detalleVentaService.crearVarios(createDto.detalles);
  }

  @Get()
  listar(@Query() paginacionDto: PaginacionDto) {
    return this.detalleVentaService.listar(paginacionDto);
  }

  @Get(':id')
  buscarPorId(@Param('id', ParseIntPipe) id: number) {
    return this.detalleVentaService.buscarPorId(id);
  }

  @Patch(':id')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateDetalleVentaDto,
  ) {
    return this.detalleVentaService.actualizar(id, updateDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  eliminar(@Param('id', ParseIntPipe) id: number) {
    return this.detalleVentaService.eliminar(id);
  }
}
