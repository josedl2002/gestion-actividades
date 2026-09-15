import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  ParseIntPipe,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Req,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ActividadInvolvedGuard } from '../common/guards/actividad-involved.guard';
import { ImagenesService } from './imagenes.service';
import { Request } from 'express';
import { v4 as uuidv4 } from 'uuid';

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp',
};

@ApiTags('Imágenes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, ActividadInvolvedGuard)
@Controller()
export class ImagenesController {
  constructor(private readonly imagenesService: ImagenesService) {}

  @Get('actividades/:id/imagenes')
  @ApiOperation({ summary: 'Listar imágenes de una actividad' })
  findAll(@Param('id', ParseIntPipe) id: number) {
    return this.imagenesService.findAll(id);
  }

  @Post('actividades/:id/imagenes')
  @UseInterceptors(
    FileInterceptor('imagen', {
      storage: diskStorage({
        destination: './uploads',
        filename: (_req, file, cb) => {
          const ext = MIME_TO_EXT[file.mimetype] || extname(file.originalname);
          cb(null, `${uuidv4()}${ext}`);
        },
      }),
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|webp)$/)) {
          return cb(new BadRequestException('Solo se permiten archivos de imagen'), false);
        }
        cb(null, true);
      },
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  @ApiOperation({ summary: 'Subir imagen de evidencia (multipart/form-data)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        imagen: { type: 'string', format: 'binary' },
        descripcion: { type: 'string' },
      },
    },
  })
  create(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
    @Body('descripcion') descripcion: string,
    @Req() req: Request,
  ) {
    if (!file) {
      throw new BadRequestException('Se requiere un archivo de imagen');
    }
    if (descripcion && descripcion.length > 500) {
      throw new BadRequestException('La descripción no puede exceder 500 caracteres');
    }
    const user = req.user as any;
    return this.imagenesService.create(id, file, descripcion, user.id);
  }

  @Patch('imagenes/:id')
  @ApiOperation({ summary: 'Actualizar descripción de imagen (solo admin o quien la subió)' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body('descripcion') descripcion: string,
    @Req() req: Request,
  ) {
    if (descripcion && descripcion.length > 500) {
      throw new BadRequestException('La descripción no puede exceder 500 caracteres');
    }
    const user = req.user as any;
    return this.imagenesService.update(id, descripcion, user.id, user.rol);
  }

  @Delete('imagenes/:id')
  @ApiOperation({ summary: 'Eliminar imagen (solo admin o quien la subió)' })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.imagenesService.remove(id, user.id, user.rol);
  }
}
