import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ResultadosService } from './resultados.service';
import { CreateResultadoDto } from './dto/resultado.dto';
import { Request } from 'express';

@ApiTags('Resultados')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('actividades/:id/resultados')
export class ResultadosController {
  constructor(private readonly resultadosService: ResultadosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar resultados de una actividad' })
  findAll(@Param('id', ParseIntPipe) id: number) {
    return this.resultadosService.findAll(id);
  }

  @Post()
  @ApiOperation({ summary: 'Registrar resultado en una actividad' })
  create(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateResultadoDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.resultadosService.create(id, dto, user.id);
  }
}
