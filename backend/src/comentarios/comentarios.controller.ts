import { Controller, Get, Post, Delete, Body, Param, ParseIntPipe, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ComentariosService } from './comentarios.service';
import { CreateComentarioDto } from './dto/comentario.dto';
import { Request } from 'express';

@ApiTags('Comentarios')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('actividades/:id/comentarios')
export class ComentariosController {
  constructor(private readonly comentariosService: ComentariosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar comentarios de una actividad' })
  findByActividad(@Param('id', ParseIntPipe) id: number) {
    return this.comentariosService.findByActividad(id);
  }

  @Post()
  @ApiOperation({ summary: 'Agregar comentario a una actividad' })
  create(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateComentarioDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.comentariosService.create(id, dto, user.id);
  }

  @Delete(':comentarioId')
  @ApiOperation({ summary: 'Eliminar comentario (autor o admin)' })
  delete(
    @Param('id', ParseIntPipe) id: number,
    @Param('comentarioId', ParseIntPipe) comentarioId: number,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.comentariosService.delete(comentarioId, user.id, user.rol);
  }
}
