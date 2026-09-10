#!/usr/bin/env python3
"""
Generador de manuales PDF para el sistema Gestión de Actividades.
Requiere: pip install fpdf2
"""

import os
from datetime import datetime
from fpdf import FPDF

DOCS_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_DIR = DOCS_DIR


class ManualPDF(FPDF):
    """Clase base para ambos manuales con formato profesional."""

    def __init__(self, title, subtitle):
        super().__init__()
        self.manual_title = title
        self.manual_subtitle = subtitle
        self.set_auto_page_break(auto=True, margin=25)
        self.set_margins(left=20, top=20, right=20)

    def header(self):
        if self.page_no() == 1:
            return
        self.set_font("Helvetica", "I", 8)
        self.set_text_color(120, 120, 120)
        self.cell(0, 8, self.manual_title, align="L")
        self.cell(0, 8, f"Página {self.page_no()}", align="R", new_x="LMARGIN", new_y="NEXT")
        self.set_draw_color(200, 200, 200)
        self.line(20, self.get_y(), 190, self.get_y())
        self.ln(4)

    def footer(self):
        self.set_y(-15)
        self.set_font("Helvetica", "I", 7)
        self.set_text_color(150, 150, 150)
        self.cell(0, 10, f"Generado: {datetime.now().strftime('%d/%m/%Y %H:%M')}", align="C")

    def cover_page(self):
        self.add_page()
        self.ln(60)
        self.set_font("Helvetica", "B", 32)
        self.set_text_color(21, 101, 192)
        self.cell(0, 15, "Gestion de Actividades", align="C", new_x="LMARGIN", new_y="NEXT")
        self.ln(5)
        self.set_font("Helvetica", "", 18)
        self.set_text_color(100, 100, 100)
        self.cell(0, 10, self.manual_subtitle, align="C", new_x="LMARGIN", new_y="NEXT")
        self.ln(15)
        self.set_draw_color(21, 101, 192)
        self.set_line_width(0.8)
        self.line(60, self.get_y(), 150, self.get_y())
        self.ln(15)
        self.set_font("Helvetica", "", 12)
        self.set_text_color(80, 80, 80)
        self.cell(0, 8, "Version: 1.0.0", align="C", new_x="LMARGIN", new_y="NEXT")
        self.cell(0, 8, f"Fecha: {datetime.now().strftime('%d de %B de %Y')}", align="C", new_x="LMARGIN", new_y="NEXT")
        self.cell(0, 8, "Tecnologias: React Native (Expo) + NestJS + PostgreSQL", align="C", new_x="LMARGIN", new_y="NEXT")
        self.ln(30)
        self.set_font("Helvetica", "I", 10)
        self.set_text_color(120, 120, 120)
        self.cell(0, 8, "Documento generado automaticamente a partir del codigo fuente", align="C", new_x="LMARGIN", new_y="NEXT")

    def section_title(self, number, title):
        self.ln(4)
        self.set_font("Helvetica", "B", 16)
        self.set_text_color(21, 101, 192)
        self.cell(0, 10, f"{number}. {title}", new_x="LMARGIN", new_y="NEXT")
        self.set_draw_color(21, 101, 192)
        self.set_line_width(0.5)
        self.line(20, self.get_y(), 190, self.get_y())
        self.ln(4)

    def subsection_title(self, title):
        self.ln(2)
        self.set_font("Helvetica", "B", 12)
        self.set_text_color(50, 50, 50)
        self.cell(0, 8, title, new_x="LMARGIN", new_y="NEXT")
        self.ln(1)

    def subsubsection_title(self, title):
        self.ln(1)
        self.set_font("Helvetica", "B", 10)
        self.set_text_color(70, 70, 70)
        self.cell(0, 7, title, new_x="LMARGIN", new_y="NEXT")
        self.ln(1)

    def body_text(self, text):
        self.set_font("Helvetica", "", 10)
        self.set_text_color(40, 40, 40)
        self.multi_cell(0, 5.5, text)
        self.ln(2)

    def bullet_item(self, text, indent=5):
        self.set_font("Helvetica", "", 10)
        self.set_text_color(40, 40, 40)
        x = self.get_x()
        self.set_x(x + indent)
        self.cell(5, 5.5, "-")
        self.multi_cell(0, 5.5, f" {text}")
        self.ln(1)

    def code_block(self, code):
        self.set_font("Courier", "", 8)
        self.set_text_color(40, 40, 40)
        self.set_fill_color(245, 245, 245)
        self.set_draw_color(220, 220, 220)
        lines = code.strip().split("\n")
        # Calculate block height
        line_h = 4.5
        block_h = len(lines) * line_h + 8
        # Check if we need a new page
        if self.get_y() + block_h > 270:
            self.add_page()
        y_start = self.get_y()
        self.rect(20, y_start, 170, block_h, style="DF")
        self.ln(4)
        for line in lines:
            self.set_x(24)
            # Truncate long lines
            if len(line) > 95:
                line = line[:92] + "..."
            self.cell(0, line_h, line, new_x="LMARGIN", new_y="NEXT")
        self.ln(4)
        self.ln(2)

    def info_box(self, text, box_type="info"):
        colors = {
            "info": (227, 242, 253, 21, 101, 192),
            "warning": (255, 243, 224, 255, 152, 0),
            "error": (255, 235, 238, 244, 67, 54),
            "success": (232, 245, 233, 76, 175, 80),
        }
        bg_r, bg_g, bg_b, tx_r, tx_g, tx_b = colors.get(box_type, colors["info"])
        self.set_fill_color(bg_r, bg_g, bg_b)
        self.set_text_color(tx_r, tx_g, tx_b)
        self.set_font("Helvetica", "B", 9)
        prefix = {"info": "INFO: ", "warning": "ADVERTENCIA: ", "error": "ERROR: ", "success": "OK: "}
        y_start = self.get_y()
        self.set_x(22)
        self.multi_cell(166, 5.5, f"{prefix.get(box_type, '')}{text}", fill=True)
        self.set_text_color(40, 40, 40)
        self.ln(3)

    def table_header(self, cols, widths):
        self.set_font("Helvetica", "B", 9)
        self.set_fill_color(21, 101, 192)
        self.set_text_color(255, 255, 255)
        for i, col in enumerate(cols):
            self.cell(widths[i], 7, col, border=1, fill=True, align="C")
        self.ln()

    def table_row(self, cols, widths, fill=False):
        self.set_font("Helvetica", "", 8)
        self.set_text_color(40, 40, 40)
        if fill:
            self.set_fill_color(245, 248, 255)
        else:
            self.set_fill_color(255, 255, 255)
        max_lines = 1
        # Calculate max height needed
        for i, col in enumerate(cols):
            lines = self.multi_cell(widths[i], 5, col, dry_run=True, output="LINES")
            if len(lines) > max_lines:
                max_lines = len(lines)
        row_h = max(7, max_lines * 5)
        y_start = self.get_y()
        if y_start + row_h > 270:
            self.add_page()
            y_start = self.get_y()
        x_start = self.get_x()
        for i, col in enumerate(cols):
            self.set_xy(x_start + sum(widths[:i]), y_start)
            self.set_fill_color(245, 248, 255) if fill else self.set_fill_color(255, 255, 255)
            self.multi_cell(widths[i], 5, col, border=1, fill=fill, max_line_height=5)
        self.set_y(y_start + row_h)

    def simple_table(self, headers, rows, widths=None):
        if widths is None:
            n = len(headers)
            widths = [170 / n] * n
        self.table_header(headers, widths)
        for i, row in enumerate(rows):
            self.table_row(row, widths, fill=(i % 2 == 0))
        self.ln(3)


# ============================================================
# MANUAL DE USUARIO
# ============================================================

def generate_user_manual():
    pdf = ManualPDF("Manual de Usuario", "Manual de Usuario")
    pdf.cover_page()

    # --- INDICE ---
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 18)
    pdf.set_text_color(21, 101, 192)
    pdf.cell(0, 10, "Indice", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(5)
    toc = [
        ("1", "Introduccion"),
        ("2", "Requisitos para utilizar la aplicacion"),
        ("3", "Acceso a la aplicacion"),
        ("4", "Inicio de sesion"),
        ("5", "Pantalla principal - Tablero"),
        ("6", "Funcionalidades del sistema"),
        ("6.1", "   Visualizar actividades"),
        ("6.2", "   Filtrar actividades por estado"),
        ("6.3", "   Cambiar estado de una actividad"),
        ("6.4", "   Crear una nueva actividad"),
        ("6.5", "   Ver detalle de una actividad"),
        ("6.6", "   Asignar trabajadores"),
        ("6.7", "   Registrar resultados"),
        ("6.8", "   Subir evidencia fotografica"),
        ("6.9", "   Gestionar usuarios (Administrador)"),
        ("7", "Estados de las actividades"),
        ("8", "Roles y permisos"),
        ("9", "Errores frecuentes"),
        ("10", "Preguntas frecuentes"),
        ("11", "Glosario"),
    ]
    for num, title in toc:
        pdf.set_font("Helvetica", "B" if "." not in num else "", 10)
        pdf.set_text_color(40, 40, 40)
        pdf.cell(0, 6, f"{num}  {title}", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(5)

    # --- 1. INTRODUCCION ---
    pdf.add_page()
    pdf.section_title("1", "Introduccion")
    pdf.body_text(
        "Gestion de Actividades es una aplicacion movil disenada para administrar y dar seguimiento "
        "a actividades de trabajo. Permite crear actividades, asignar trabajadores, registrar resultados "
        "y capturar evidencia fotografica, todo desde tu telefono o computadora."
    )
    pdf.body_text(
        "La aplicacion esta disenada para tres tipos de usuario:"
    )
    pdf.bullet_item("Administrador: Control total del sistema, gestiona usuarios y actividades.")
    pdf.bullet_item("Encargado: Crea y administra actividades asignadas a su cargo.")
    pdf.bullet_item("Trabajador: Visualiza actividades asignadas, registra resultados y evidencia.")

    # --- 2. REQUISITOS ---
    pdf.section_title("2", "Requisitos para utilizar la aplicacion")
    pdf.body_text("Para usar la aplicacion necesitas:")
    pdf.bullet_item("Un dispositivo movil con Android o iOS, o un navegador web moderno (Chrome, Firefox, Safari, Edge).")
    pdf.bullet_item("Conexion a Internet (la aplicacion se comunica con un servidor).")
    pdf.bullet_item("Si usas Expo Go: la app Expo Go instalada desde Google Play Store o Apple App Store.")
    pdf.bullet_item("Credenciales de acceso (email y contrasena) proporcionadas por el administrador.")

    # --- 3. ACCESO ---
    pdf.section_title("3", "Acceso a la aplicacion")
    pdf.subsection_title("3.1 Desde la web (navegador)")
    pdf.body_text(
        "Abre tu navegador y navega a la direccion del servidor. "
        "En entorno de desarrollo local se ejecuta en http://localhost:8081."
    )
    pdf.subsection_title("3.2 Desde Expo Go (movil)")
    pdf.body_text(
        "1. Instala Expo Go desde Google Play Store o Apple App Store.\n"
        "2. Asegurate de que tu telefono y computadora esten en la misma red WiFi.\n"
        "3. En la terminal del proyecto, ejecuta: npx expo start\n"
        "4. Escanea el codigo QR que aparece en pantalla con la app Expo Go."
    )
    pdf.info_box("Si el telefono no se conecta al servidor, verifica que ambos dispositivos esten en la misma red y que la direccion IP del servidor sea correcta.", "info")

    # --- 4. INICIO DE SESION ---
    pdf.section_title("4", "Inicio de sesion")
    pdf.body_text(
        "Al abrir la aplicacion, veras la pantalla de inicio de sesion. "
        "Debes ingresar tu email y contrasena para acceder."
    )
    pdf.subsection_title("4.1 Campos del formulario")
    pdf.simple_table(
        ["Campo", "Descripcion", "Validaciones"],
        [
            ["Email", "Direccion de correo electronico", "Obligatorio, formato email valido"],
            ["Contrasena", "Contrasena de acceso", "Obligatorio, minimo 6 caracteres"],
        ],
        [40, 70, 60]
    )
    pdf.subsection_title("4.2 Proceso de inicio de sesion")
    pdf.body_text(
        "1. Ingresa tu email en el primer campo.\n"
        "2. Ingresa tu contrasena en el segundo campo.\n"
        "3. Presiona el boton 'Iniciar Sesion'.\n"
        "4. Si los datos son correctos, seras redirigido al tablero principal.\n"
        "5. Si los datos son incorrectos, veras un mensaje de error en rojo."
    )
    pdf.subsection_title("4.3 Credenciales de prueba")
    pdf.info_box("Estas credenciales son solo para pruebas. En produccion, el administrador crea las cuentas.", "warning")
    pdf.simple_table(
        ["Rol", "Email", "Contrasena"],
        [
            ["Administrador", "admin@sistema.com", "admin123"],
            ["Encargado", "encargado@sistema.com", "encargado123"],
            ["Trabajador", "trabajador@sistema.com", "trabajador123"],
        ],
        [40, 70, 60]
    )

    # --- 5. PANTALLA PRINCIPAL ---
    pdf.section_title("5", "Pantalla principal - Tablero")
    pdf.body_text(
        "Despues de iniciar sesion, accedes al tablero principal. "
        "Esta pantalla muestra todas las actividades visibles para tu rol."
    )
    pdf.subsection_title("5.1 Elementos de la pantalla")
    pdf.bullet_item("Barra de filtros (parte superior): Chips con los estados (Todas, Pendiente, En Proceso, Completada, Cancelada). Presiona un chip para filtrar.")
    pdf.bullet_item("Lista de actividades: Cada actividad se muestra como una tarjeta con titulo, estado, ubicacion, fechas y trabajadores asignados.")
    pdf.bullet_item("Boton '+': Aparece solo para Administradores y Encargados. Permite crear una nueva actividad.")
    pdf.bullet_item("Boton 'Salir': En la esquina superior derecha. Cierra la sesion actual.")
    pdf.bullet_item("Tab 'Usuarios': Solo visible para Administradores. Permite gestionar usuarios del sistema.")

    # --- 6. FUNCIONALIDADES ---
    pdf.section_title("6", "Funcionalidades del sistema")

    pdf.subsection_title("6.1 Visualizar actividades")
    pdf.body_text(
        "Al entrar al tablero, se muestran todas las actividades asignadas a tu usuario. "
        "Cada tarjeta muestra: titulo, estado (con color), ubicacion, rango de fechas y avatares de trabajadores asignados."
    )
    pdf.body_text(
        "La cantidad de actividades que ves depende de tu rol:\n"
        "- Administrador: Ve todas las actividades del sistema.\n"
        "- Encargado: Solo ve las actividades que el/ella creo.\n"
        "- Trabajador: Solo ve actividades donde esta asignado."
    )

    pdf.subsection_title("6.2 Filtrar actividades por estado")
    pdf.body_text(
        "En la parte superior hay chips de filtro. Presiona uno para ver solo actividades de ese estado. "
        "Presiona de nuevo para quitar el filtro y ver todas."
    )
    pdf.simple_table(
        ["Filtro", "Color", "Que muestra"],
        [
            ["Todas", "Gris", "Muestra todas las actividades"],
            ["Pendiente", "Naranja", "Solo actividades pendientes"],
            ["En Proceso", "Azul", "Solo actividades en proceso"],
            ["Completada", "Verde", "Solo actividades completadas"],
            ["Cancelada", "Rojo", "Solo actividades canceladas"],
        ],
        [35, 30, 105]
    )

    pdf.subsection_title("6.3 Cambiar estado de una actividad")
    pdf.body_text(
        "Si tienes permisos (Administrador o Encargado), veras un boton 'Cambiar estado' en la tarjeta. "
        "Al presionarlo se abre un modal con las opciones de estado disponibles."
    )
    pdf.body_text(
        "1. Presiona 'Cambiar estado' en la tarjeta de la actividad.\n"
        "2. Se abre un modal con las opciones disponibles.\n"
        "3. Selecciona el nuevo estado.\n"
        "4. Aparece un cuadro de confirmacion. Presiona Aceptar para confirmar.\n"
        "5. El estado se actualiza automaticamente."
    )
    pdf.info_box("Los Trabajadores solo pueden mover actividades de Pendiente a En Proceso, y de En Proceso a Completada.", "info")

    pdf.subsection_title("6.4 Crear una nueva actividad")
    pdf.body_text(
        "Solo los Administradores y Encargados pueden crear actividades. "
        "Presiona el boton '+' en la esquina inferior derecha del tablero."
    )
    pdf.body_text("Campos del formulario de creacion:")
    pdf.simple_table(
        ["Campo", "Obligatorio", "Descripcion"],
        [
            ["Titulo", "Si", "Nombre de la actividad (maximo 200 caracteres)"],
            ["Descripcion", "No", "Detalle de la actividad"],
            ["Ubicacion", "No", "Donde se realiza (ej: Edificio A, Piso 3)"],
            ["Fecha inicio", "Si", "Fecha de inicio (formato YYYY-MM-DD)"],
            ["Fecha fin", "No", "Fecha de finalizacion estimada"],
        ],
        [35, 25, 110]
    )
    pdf.body_text(
        "1. Presiona el boton '+' en el tablero.\n"
        "2. Completa los campos obligatorios (Titulo y Fecha inicio).\n"
        "3. Presiona 'Crear Actividad'.\n"
        "4. Seras redirigido al tablero donde vera la nueva actividad."
    )

    pdf.subsection_title("6.5 Ver detalle de una actividad")
    pdf.body_text(
        "Presiona sobre cualquier tarjeta de actividad para ver su detalle. "
        "La pantalla de detalle tiene 4 pestanas:"
    )
    pdf.bullet_item("Resumen: Informacion general (titulo, descripcion, ubicacion, fechas, estado, encargado).")
    pdf.bullet_item("Personas: Trabajadores asignados. Boton '+ Agregar' para asignar nuevos (solo Encargado/Admin).")
    pdf.bullet_item("Resultados: Lista de resultados registrados. Formulario para agregar nuevos.")
    pdf.bullet_item("Evidencia: Fotos adjuntas. Boton para subir nuevas imagenes.")

    pdf.subsection_title("6.6 Asignar trabajadores")
    pdf.body_text(
        "Solo Administradores y Encargados pueden asignar trabajadores."
    )
    pdf.body_text(
        "1. Entra al detalle de la actividad.\n"
        "2. Ve a la pestana 'Personas'.\n"
        "3. Presiona '+ Agregar'.\n"
        "4. Se abre un modal con la lista de trabajadores disponibles.\n"
        "5. Presiona sobre el trabajador que deseas asignar.\n"
        "6. El trabajador aparece en la lista de asignados."
    )
    pdf.body_text(
        "Para quitar un trabajador:\n"
        "1. En la pestana 'Personas', presiona el boton 'X' junto al trabajador.\n"
        "2. Confirma la accion en el cuadro de dialogo."
    )

    pdf.subsection_title("6.7 Registrar resultados")
    pdf.body_text(
        "Cualquier usuario puede registrar resultados en una actividad (si esta asignado o es Encargado/Admin)."
    )
    pdf.body_text(
        "1. Entra al detalle de la actividad.\n"
        "2. Ve a la pestana 'Resultados'.\n"
        "3. Escribe el resultado en el campo 'Resultado'.\n"
        "4. Opcionalmente, agrega una observacion.\n"
        "5. Presiona 'Agregar Resultado'."
    )

    pdf.subsection_title("6.8 Subir evidencia fotografica")
    pdf.body_text(
        "Puedes adjuntar fotos como evidencia de una actividad."
    )
    pdf.body_text(
        "1. Entra al detalle de la actividad.\n"
        "2. Ve a la pestana 'Evidencia'.\n"
        "3. Presiona 'Tomar/Subir Foto'.\n"
        "4. Selecciona una imagen de tu galeria.\n"
        "5. La imagen se sube automaticamente."
    )
    pdf.body_text(
        "Para eliminar una imagen:\n"
        "- Presiona 'Eliminar' debajo de la imagen.\n"
        "- Solo el administrador o quien subio la imagen pueden eliminarla."
    )

    pdf.subsection_title("6.9 Gestionar usuarios (Administrador)")
    pdf.body_text(
        "Solo los Administradores pueden acceder a la pestana 'Usuarios'. "
        "Desde ahi pueden crear, editar y desactivar usuarios."
    )
    pdf.body_text("Crear usuario:")
    pdf.body_text(
        "1. Presiona '+ Nuevo Usuario'.\n"
        "2. Completa nombre, apellido, email, contrasena y selecciona el rol.\n"
        "3. Presiona 'Guardar'."
    )
    pdf.body_text("Editar usuario:")
    pdf.body_text(
        "1. Presiona 'Editar' en la tarjeta del usuario.\n"
        "2. Modifica los campos deseados.\n"
        "3. Deja la contrasena vacia si no deseas cambiarla.\n"
        "4. Presiona 'Guardar'."
    )
    pdf.body_text("Desactivar usuario:")
    pdf.body_text(
        "1. Presiona 'Desactivar' en la tarjeta del usuario.\n"
        "2. Confirma la accion.\n"
        "3. El usuario queda inactivo y no podra iniciar sesion."
    )

    # --- 7. ESTADOS ---
    pdf.section_title("7", "Estados de las actividades")
    pdf.body_text("Las actividades pasan por los siguientes estados:")
    pdf.simple_table(
        ["Estado", "Color", "Significado"],
        [
            ["PENDIENTE", "Naranja", "Actividad creada, aun no iniciada"],
            ["EN_PROCESO", "Azul", "Actividad en ejecucion"],
            ["COMPLETADA", "Verde", "Actividad finalizada exitosamente"],
            ["CANCELADA", "Rojo", "Actividad cancelada"],
        ],
        [35, 25, 110]
    )
    pdf.body_text("Transiciones permitidas:")
    pdf.simple_table(
        ["Desde", "Administrador/Encargado puede ir a", "Trabajador puede ir a"],
        [
            ["PENDIENTE", "En Proceso, Completada, Cancelada", "En Proceso"],
            ["EN_PROCESO", "Pendiente, Completada, Cancelada", "Completada"],
            ["COMPLETADA", "Pendiente, En Proceso, Cancelada", "Ninguno"],
            ["CANCELADA", "Pendiente, En Proceso, Completada", "Ninguno"],
        ],
        [30, 80, 60]
    )

    # --- 8. ROLES ---
    pdf.section_title("8", "Roles y permisos")
    pdf.simple_table(
        ["Accion", "Administrador", "Encargado", "Trabajador"],
        [
            ["Ver todas las actividades", "Si", "No (solo propias)", "No (solo asignadas)"],
            ["Crear actividades", "Si", "Si", "No"],
            ["Editar actividades", "Si", "Solo propias", "No"],
            ["Cambiar estado", "Si (cualquiera)", "Si (propias)", "Solo flujo definido"],
            ["Asignar trabajadores", "Si", "Si", "No"],
            ["Registrar resultados", "Si", "Si", "Si (si asignado)"],
            ["Subir evidencia", "Si", "Si", "Si"],
            ["Eliminar evidencia", "Si", "Si (propia)", "Si (propia)"],
            ["Gestionar usuarios", "Si", "No", "No"],
        ],
        [45, 35, 50, 40]
    )

    # --- 9. ERRORES ---
    pdf.section_title("9", "Errores frecuentes")
    pdf.simple_table(
        ["Error", "Causa", "Solucion"],
        [
            ["Credenciales invalidas", "Email o contrasena incorrectos", "Verifica los datos. Si olvidaste tu contrasena, contacta al administrador."],
            ["No hay actividades", "No hay actividades visibles para tu rol", "Contacta al administrador para que te asigne actividades."],
            ["No se puede cambiar estado", "Transicion no permitida para tu rol", "Verifica las transiciones permitidas segun tu rol."],
            ["Error al subir imagen", "Formato no soportado o archivo muy grande", "Usa formato JPG, PNG, GIF o WebP. Maximo 10MB."],
            ["Error de conexion", "Servidor no disponible o sin Internet", "Verifica tu conexion a Internet y que el servidor este activo."],
        ],
        [40, 55, 75]
    )

    # --- 10. PREGUNTAS ---
    pdf.section_title("10", "Preguntas frecuentes")
    pdf.subsection_title("P: Puedo usar la app sin Internet?")
    pdf.body_text("No. La aplicacion requiere conexion a Internet para comunicarse con el servidor.")
    pdf.subsection_title("P: Que hago si olvido mi contrasena?")
    pdf.body_text("Contacta al administrador del sistema para que restablezca tu contrasena.")
    pdf.subsection_title("P: Puedo crear actividades siendo Trabajador?")
    pdf.body_text("No. Solo los Administradores y Encargados pueden crear actividades.")
    pdf.subsection_title("P: Que pasa si desactivo un usuario?")
    pdf.body_text("El usuario no podra iniciar sesion. Sus actividades y registros se mantienen en el sistema.")
    pdf.subsection_title("P: Puedo ver actividades de otros encargados?")
    pdf.body_text("No. Cada encargado solo ve las actividades que el/ella creo. El Administrador ve todas.")

    # --- 11. GLOSARIO ---
    pdf.section_title("11", "Glosario")
    pdf.simple_table(
        ["Termino", "Definicion"],
        [
            ["Actividad", "Una tarea o trabajo que se registra en el sistema para su seguimiento."],
            ["Encargado", "Usuario responsable de crear y administrar actividades."],
            ["Trabajador", "Usuario asignado a actividades para ejecutar tareas y registrar resultados."],
            ["Estado", "Fase actual de una actividad (Pendiente, En Proceso, Completada, Cancelada)."],
            ["Evidencia", "Fotografias adjuntas a una actividad como prueba del trabajo realizado."],
            ["Resultado", "Registro escrito del avance o resultado de una actividad."],
            ["Tablero", "Pantalla principal que muestra la lista de actividades en tarjetas."],
            ["Expo Go", "Aplicacion para ejecutar apps de Expo sin necesidad de compilar."],
        ],
        [35, 135]
    )

    # Save
    output_path = os.path.join(OUTPUT_DIR, "MANUAL_DE_USUARIO.pdf")
    pdf.output(output_path)
    print(f"Manual de Usuario generado: {output_path}")
    return output_path


# ============================================================
# MANUAL DEL PROGRAMADOR
# ============================================================

def generate_programmer_manual():
    pdf = ManualPDF("Manual del Programador", "Manual del Programador")
    pdf.cover_page()

    # --- INDICE ---
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 18)
    pdf.set_text_color(21, 101, 192)
    pdf.cell(0, 10, "Indice", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(5)
    toc = [
        ("1", "Descripcion general"),
        ("2", "Stack tecnologico"),
        ("3", "Requisitos de desarrollo"),
        ("4", "Instalacion del proyecto"),
        ("5", "Estructura del proyecto"),
        ("6", "Arquitectura del sistema"),
        ("7", "Backend - NestJS"),
        ("7.1", "   Modulos y controladores"),
        ("7.2", "   Endpoints API"),
        ("7.3", "   Autenticacion y JWT"),
        ("7.4", "   Guards y roles"),
        ("7.5", "   Filtros de excepciones"),
        ("8", "Base de datos"),
        ("8.1", "   Modelos Prisma"),
        ("8.2", "   Relaciones"),
        ("8.3", "   Seed de datos"),
        ("9", "Frontend - React Native"),
        ("9.1", "   Navegacion"),
        ("9.2", "   Pantallas"),
        ("9.3", "   Componentes API"),
        ("9.4", "   Estado y React Query"),
        ("9.5", "   Autenticacion en el cliente"),
        ("10", "Variables de entorno"),
        ("11", "Imagenes y archivos"),
        ("12", "Scripts disponibles"),
        ("13", "Testing"),
        ("14", "Linting y calidad"),
        ("15", "Build y despliegue"),
        ("16", "Solucion de problemas"),
        ("17", "Limitaciones y pendientes"),
    ]
    for num, title in toc:
        pdf.set_font("Helvetica", "B" if "." not in num else "", 10)
        pdf.set_text_color(40, 40, 40)
        pdf.cell(0, 6, f"{num}  {title}", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(5)

    # --- 1. DESCRIPCION GENERAL ---
    pdf.add_page()
    pdf.section_title("1", "Descripcion general")
    pdf.body_text(
        "Gestion de Actividades es un sistema completo para administrar tareas de trabajo "
        "con roles basados en permisos. Consta de un frontend movil (React Native/Expo) y "
        "un backend API (NestJS) con base de datos PostgreSQL."
    )
    pdf.subsection_title("Objetivo")
    pdf.body_text(
        "Permitir que equipos de trabajo creen, asignen y den seguimiento a actividades, "
        "registrando resultados y evidencia fotografica."
    )
    pdf.subsection_title("Arquitectura general")
    pdf.code_block(
        "Aplicacion React Native (Expo)\n"
        "        |\n"
        "   Axios HTTP + JWT\n"
        "        |\n"
        "   Backend NestJS (puerto 3000)\n"
        "        |\n"
        "   Prisma ORM\n"
        "        |\n"
        "   PostgreSQL (gestionar_actividades)"
    )

    # --- 2. STACK TECNOLOGICO ---
    pdf.section_title("2", "Stack tecnologico")
    pdf.simple_table(
        ["Capa", "Tecnologia", "Version"],
        [
            ["Frontend", "React Native", "0.76.9"],
            ["Framework Frontend", "Expo", "~52.0.0"],
            ["Lenguaje Frontend", "TypeScript", "^5.3.0"],
            ["Estado Frontend", "@tanstack/react-query", "^5.0.0"],
            ["Navegacion", "@react-navigation/native + native-stack + bottom-tabs", "^7.0.0"],
            ["Formularios", "react-hook-form + zod", "^7.50.0 / ^3.22.0"],
            ["HTTP Client", "axios", "^1.7.0"],
            ["Backend", "NestJS", "^12.x"],
            ["ORM", "Prisma Client", "5.22.0"],
            ["Base de datos", "PostgreSQL", "Cualquier version reciente"],
            ["Auth Backend", "@nestjs/passport + passport-jwt", "^11.x / ^4.x"],
            ["Hashing", "bcrypt", "^6.x"],
            ["API Docs", "@nestjs/swagger", "^12.x"],
            ["Testing Backend", "Vitest", "^4.x"],
        ],
        [30, 80, 60]
    )

    # --- 3. REQUISITOS ---
    pdf.section_title("3", "Requisitos de desarrollo")
    pdf.bullet_item("Node.js >= 18.x (recomendado 20.x LTS)")
    pdf.bullet_item("npm >= 9.x (o yarn/pnpm)")
    pdf.bullet_item("Expo CLI >= 12.x (npm install -g expo-cli)")
    pdf.bullet_item("PostgreSQL >= 14 (corriendo en localhost:5432)")
    pdf.bullet_item("Android Studio (para emulador Android, opcional)")
    pdf.bullet_item("Xcode (para iOS, solo macOS)")
    pdf.bullet_item("Expo Go app en el dispositivo movil (para pruebas rapidas)")

    # --- 4. INSTALACION ---
    pdf.section_title("4", "Instalacion del proyecto")
    pdf.subsection_title("4.1 Clonar el repositorio")
    pdf.code_block("cd /var/www/html\ngit clone <url-del-repositorio> gestion\ncd gestion")
    pdf.subsection_title("4.2 Configurar base de datos")
    pdf.body_text(
        "1. Asegurate de que PostgreSQL este corriendo.\n"
        "2. Crea la base de datos (o verifica que exista):"
    )
    pdf.code_block(
        "psql -U postgres -c \"CREATE DATABASE gestionar_actividades;\""
    )
    pdf.body_text(
        "3. Configura las variables de entorno en backend/.env:"
    )
    pdf.code_block(
        "DATABASE_URL=\"postgresql://postgres:***@localhost:5432/gestionar_actividades?schema=public\"\n"
        "JWT_SECRET=\"tu-secreto-aqui\"\n"
        "JWT_EXPIRATION=\"24h\"\n"
        "PORT=3000"
    )
    pdf.subsection_title("4.3 Instalar y configurar el backend")
    pdf.code_block(
        "cd backend\n"
        "npm install\n"
        "npx prisma generate\n"
        "npx prisma db pull\n"
        "npm run db:seed\n"
        "npm run start:dev"
    )
    pdf.info_box("El backend debe estar corriendo en el puerto 3000 antes de iniciar el frontend.", "info")
    pdf.subsection_title("4.4 Instalar y ejecutar el frontend")
    pdf.code_block(
        "cd mobile\n"
        "npm install\n"
        "npx expo start --web"
    )
    pdf.body_text(
        "Para ejecutar en Expo Go (movil):\n"
        "1. Asegurate de que telefono y computadora esten en la misma red.\n"
        "2. Ejecuta: npx expo start\n"
        "3. Escanea el codigo QR con Expo Go."
    )

    # --- 5. ESTRUCTURA ---
    pdf.section_title("5", "Estructura del proyecto")
    pdf.code_block(
        "gestion/\n"
        "  backend/\n"
        "    src/\n"
        "      main.ts                          # Punto de entrada\n"
        "      app.module.ts                   # Modulo raiz\n"
        "      prisma/\n"
        "        prisma.module.ts              # Modulo Prisma\n"
        "        prisma.service.ts             # Servicio Prisma\n"
        "      auth/\n"
        "        auth.module.ts                # Modulo de autenticacion\n"
        "        auth.service.ts               # Logica de login\n"
        "        auth.controller.ts            # POST /auth/login\n"
        "        jwt.strategy.ts               # Estrategia JWT\n"
        "        jwt-auth.guard.ts             # Guard JWT\n"
        "        dto/login.dto.ts              # DTO de login\n"
        "      usuarios/\n"
        "        usuarios.module.ts\n"
        "        usuarios.service.ts           # CRUD usuarios\n"
        "        usuarios.controller.ts        # Endpoints /usuarios\n"
        "        dto/usuario.dto.ts\n"
        "      actividades/\n"
        "        actividades.module.ts\n"
        "        actividades.service.ts        # CRUD + transiciones\n"
        "        actividades.controller.ts     # Endpoints /actividades\n"
        "        dto/actividad.dto.ts\n"
        "      asignaciones/\n"
        "        asignaciones.module.ts\n"
        "        asignaciones.service.ts       # Asignar/quitar trabajadores\n"
        "        asignaciones.controller.ts\n"
        "        dto/asignacion.dto.ts\n"
        "      resultados/\n"
        "        resultados.module.ts\n"
        "        resultados.service.ts         # Registro de resultados\n"
        "        resultados.controller.ts\n"
        "        dto/resultado.dto.ts\n"
        "      imagenes/\n"
        "        imagenes.module.ts\n"
        "        imagenes.service.ts           # Upload de imagenes\n"
        "        imagenes.controller.ts\n"
        "        dto/imagen.dto.ts\n"
        "      common/\n"
        "        guards/roles.guard.ts         # Guard de roles\n"
        "        decorators/roles.decorator.ts # @Roles() decorator\n"
        "        filters/http-exception.filter.ts\n"
        "    prisma/\n"
        "      schema.prisma                   # Esquema de BD\n"
        "      seed.ts                         # Datos iniciales\n"
        "    uploads/                          # Archivos subidos\n"
        "    .env                              # Variables de entorno\n"
        "    package.json\n"
        "    tsconfig.json\n"
        "  mobile/\n"
        "    src/\n"
        "      App.tsx                         # Entry point\n"
        "      index.ts                        # registerRootComponent\n"
        "      api/\n"
        "        client.ts                     # Axios + interceptors\n"
        "        auth.ts                       # Servicio de login\n"
        "        actividades.ts                # Servicio de actividades\n"
        "        usuarios.ts                   # Servicio de usuarios\n"
        "        resultados.ts                 # Servicio de resultados\n"
        "        imagenes.ts                   # Servicio de imagenes\n"
        "      context/\n"
        "        AuthContext.tsx               # Estado de autenticacion\n"
        "      navigation/\n"
        "        AppNavigator.tsx              # Navegacion principal\n"
        "      screens/\n"
        "        LoginScreen.tsx              # Pantalla de login\n"
        "        BoardScreen.tsx              # Tablero de actividades\n"
        "        ActivityDetailScreen.tsx     # Detalle de actividad\n"
        "        CreateActivityScreen.tsx     # Crear actividad\n"
        "        UsersAdminScreen.tsx         # Gestionar usuarios\n"
        "      types/\n"
        "        index.ts                     # Interfaces TypeScript\n"
        "    app.json                          # Configuracion Expo\n"
        "    package.json\n"
        "    tsconfig.json\n"
        "    eas.json                          # Config EAS Build"
    )

    # --- 6. ARQUITECTURA ---
    pdf.section_title("6", "Arquitectura del sistema")
    pdf.body_text(
        "El sistema sigue una arquitectura cliente-servidor con separation of concerns:"
    )
    pdf.code_block(
        " React Native (Expo)     Cliente movil/web\n"
        "        |                         \n"
        "   Axios HTTP + JWT               \n"
        "   Interceptor de auth             \n"
        "        |                         \n"
        " NestJS Backend (3000)    API REST  \n"
        "   - Guards (JWT + Roles)          \n"
        "   - Controllers -> Services       \n"
        "   - DTOs (validacion)             \n"
        "        |                         \n"
        " Prisma ORM              Capa de datos\n"
        "        |                         \n"
        " PostgreSQL (5432)       Base de datos"
    )
    pdf.subsection_title("Flujo de una peticion autenticada")
    pdf.body_text(
        "1. El cliente agrega el header Authorization: Bearer <token> via interceptor.\n"
        "2. El guard JwtAuthGuard valida el token y extrae el usuario.\n"
        "3. El guard RolesGuard verifica que el usuario tenga el rol requerido.\n"
        "4. El controller recibe la peticion y delega al service.\n"
        "5. El service ejecuta la logica de negocio y consulta Prisma.\n"
        "6. Prisma genera SQL y consulta PostgreSQL.\n"
        "7. La respuesta viaja en reversa al cliente."
    )

    # --- 7. BACKEND ---
    pdf.add_page()
    pdf.section_title("7", "Backend - NestJS")

    pdf.subsection_title("7.1 Modulos y controladores")
    pdf.simple_table(
        ["Modulo", "Ruta base", "Responsabilidad"],
        [
            ["AuthModule (Global)", "/auth", "Login y generacion de JWT"],
            ["UsuariosModule", "/usuarios", "CRUD de usuarios"],
            ["ActividadesModule", "/actividades", "CRUD de actividades + estados"],
            ["AsignacionesModule", "/actividades/:id/trabajadores", "Asignar/quitar trabajadores"],
            ["ResultadosModule", "/actividades/:id/resultados", "Registro de resultados"],
            ["ImagenesModule", "/actividades/:id/imagenes + /imagenes/:id", "Upload y eliminacion de imagenes"],
            ["PrismaModule (Global)", "N/A", "Conexion a base de datos"],
        ],
        [40, 55, 75]
    )

    pdf.subsection_title("7.2 Endpoints API")
    pdf.body_text("Autenticacion:")
    pdf.simple_table(
        [" Metodo", "Ruta", "Auth", "Roles", "Descripcion"],
        [
            ["POST", "/auth/login", "No", "Todos", "Inicio de sesion"],
        ],
        [20, 35, 15, 30, 70]
    )
    pdf.body_text("Usuarios:")
    pdf.simple_table(
        [" Metodo", "Ruta", "Auth", "Roles", "Descripcion"],
        [
            ["GET", "/usuarios", "Si", "ADMIN, ENC", "Listar (filtro ?rol=)"],
            ["GET", "/usuarios/:id", "Si", "ADMIN", "Obtener usuario"],
            ["POST", "/usuarios", "Si", "ADMIN", "Crear usuario"],
            ["PATCH", "/usuarios/:id", "Si", "ADMIN", "Actualizar usuario"],
            ["DELETE", "/usuarios/:id", "Si", "ADMIN", "Desactivar usuario"],
        ],
        [20, 35, 15, 35, 65]
    )
    pdf.body_text("Actividades:")
    pdf.simple_table(
        [" Metodo", "Ruta", "Auth", "Roles", "Descripcion"],
        [
            ["GET", "/actividades", "Si", "Todos", "Listar (filtro ?estado=)"],
            ["GET", "/actividades/:id", "Si", "Todos", "Detalle completo"],
            ["POST", "/actividades", "Si", "ADMIN, ENC", "Crear actividad"],
            ["PATCH", "/actividades/:id", "Si", "ADMIN, ENC", "Actualizar actividad"],
            ["PATCH", "/actividades/:id/estado", "Si", "Todos", "Cambiar estado"],
        ],
        [20, 40, 15, 35, 60]
    )
    pdf.body_text("Asignaciones, Resultados e Imagenes:")
    pdf.simple_table(
        [" Metodo", "Ruta", "Auth", "Roles", "Descripcion"],
        [
            ["POST", "/actividades/:id/trabajadores", "Si", "ADMIN, ENC", "Asignar trabajador"],
            ["DELETE", "/actividades/:id/trabajadores/:tid", "Si", "ADMIN, ENC", "Quitar trabajador"],
            ["GET", "/actividades/:id/resultados", "Si", "Todos", "Listar resultados"],
            ["POST", "/actividades/:id/resultados", "Si", "Todos", "Crear resultado"],
            ["GET", "/actividades/:id/imagenes", "Si", "Todos", "Listar imagenes"],
            ["POST", "/actividades/:id/imagenes", "Si", "Todos", "Subir imagen"],
            ["DELETE", "/imagenes/:id", "Si", "ADMIN, owner", "Eliminar imagen"],
        ],
        [20, 50, 15, 35, 50]
    )

    pdf.subsection_title("7.3 Autenticacion y JWT")
    pdf.body_text(
        "El sistema usa JWT (JSON Web Tokens) para autenticacion stateless."
    )
    pdf.bullet_item("El payload del JWT contiene: { sub: usuario.id, rol: usuario.rol }")
    pdf.bullet_item("La contrasena se compara con bcrypt.compare().")
    pdf.bullet_item("El token tiene una expiracion configurable (default: 24h).")
    pdf.bullet_item("El guard JwtAuthGuard extrae y valida el token de cada peticion.")
    pdf.bullet_item("Los usuarios inactivos reciben 401 igual que credenciales incorrectas.")

    pdf.subsection_title("7.4 Guards y roles")
    pdf.body_text(
        "El sistema usa un sistema de decoradores y guards para controlar acceso:"
    )
    pdf.bullet_item("@Roles('ADMINISTRADOR', 'ENCARGADO'): Decorador que define los roles permitidos en un endpoint.")
    pdf.bullet_item("RolesGuard: Guard que verifica si el rol del usuario esta en la lista de roles permitidos.")
    pdf.bullet_item("JwtAuthGuard: Guard que valida el token JWT y adjunta el usuario al request.")

    pdf.subsection_title("7.5 Filtros de excepciones")
    pdf.body_text(
        "El AllExceptionsFilter captura todas las excepciones y retorna un formato consistente:"
    )
    pdf.code_block(
        '{\n  "statusCode": 400,\n  "message": ["Mensaje de error"],\n  "timestamp": "2026-09-09T12:00:00.000Z"\n}'
    )

    # --- 8. BASE DE DATOS ---
    pdf.add_page()
    pdf.section_title("8", "Base de datos")

    pdf.subsection_title("8.1 Modelos Prisma")
    pdf.body_text("El esquema define 6 modelos:")
    pdf.simple_table(
        ["Modelo", "Tabla", "Descripcion"],
        [
            ["usuarios", "usuarios", "Cuentas de usuario del sistema"],
            ["trabajadores", "trabajadores", "Perfil de trabajador (relacion 1:1 con usuarios)"],
            ["actividades", "actividades", "Tareas/actividades a gestionar"],
            ["actividad_trabajador", "actividad_trabajador", "Tabla junction N:M entre actividades y trabajadores"],
            ["resultados", "resultados", "Registros de resultados de actividades"],
            ["imagenes", "imagenes", "Fotografias/evidencia de actividades"],
        ],
        [40, 40, 90]
    )

    pdf.subsection_title("8.2 Relaciones")
    pdf.body_text("Diagrama de relaciones:")
    pdf.code_block(
        "usuarios (1) ---- (N) actividades     [encargado_id]\n"
        "usuarios (1) ---- (1) trabajadores    [usuario_id, opcional]\n"
        "usuarios (1) ---- (N) actividad_trabajador\n"
        "usuarios (1) ---- (N) imagenes        [subido_por]\n"
        "usuarios (1) ---- (N) resultados      [registrado_por]\n"
        "actividades (1) -- (N) actividad_trabajador\n"
        "actividades (1) -- (N) imagenes\n"
        "actividades (1) -- (N) resultados\n"
        "trabajadores (1) - (N) actividad_trabajador"
    )

    pdf.subsection_title("Campos principales de actividades")
    pdf.simple_table(
        ["Campo", "Tipo", "Constraints"],
        [
            ["id", "BigInt", "PK, autoincrement"],
            ["titulo", "String", "VarChar(200), requerido"],
            ["descripcion", "String?", "Opcional"],
            ["ubicacion", "String?", "VarChar(255), opcional"],
            ["fecha_inicio", "DateTime", "Tipo fecha, requerido"],
            ["fecha_fin", "DateTime?", "Opcional"],
            ["estado", "String", "VarChar(20), default PENDIENTE, indexado"],
            ["encargado_id", "BigInt", "FK -> usuarios, indexado"],
        ],
        [35, 30, 105]
    )

    pdf.subsection_title("8.3 Seed de datos")
    pdf.body_text(
        "El script prisma/seed.ts crea datos iniciales:"
    )
    pdf.bullet_item("Usuario Admin: admin@sistema.com / admin123 (ADMINISTRADOR)")
    pdf.bullet_item("Usuario Encargado: encargado@sistema.com / encargado123 (ENCARGADO)")
    pdf.bullet_item("Usuario Trabajador: trabajador@sistema.com / trabajador123 (TRABAJADOR)")
    pdf.bullet_item("Un registro en tabla trabajadores vinculado al usuario TRABAJADOR")
    pdf.body_text("Para ejecutar el seed:")
    pdf.code_block("npm run db:seed")

    # --- 9. FRONTEND ---
    pdf.add_page()
    pdf.section_title("9", "Frontend - React Native")

    pdf.subsection_title("9.1 Navegacion")
    pdf.body_text(
        "Se usa React Navigation v7 con Stack y Bottom Tabs."
    )
    pdf.code_block(
        "NavigationContainer\n"
        "  |\n"
        "  Stack.Navigator\n"
        "    |\n"
        "    +-- Login (sin header)           [si no hay usuario]\n"
        "    |\n"
        "    +-- Main (sin header)            [si hay usuario]\n"
        "    |     |\n"
        "    |     Tab.Navigator\n"
        "    |       |\n"
        "    |       +-- Board (Tab)          [Tablero de actividades]\n"
        "    |       +-- Users (Tab)          [Solo ADMIN]\n"
        "    |\n"
        "    +-- ActivityDetail (stack)       [Detalle de actividad]\n"
        "    +-- CreateActivity (stack)       [Crear actividad]"
    )
    pdf.body_text(
        "La proteccion de rutas se basa en el contexto AuthContext: "
        "si no hay usuario logueado, solo se muestra Login."
    )

    pdf.subsection_title("9.2 Pantallas")
    pdf.simple_table(
        ["Pantalla", "Archivo", "Descripcion"],
        [
            ["LoginScreen", "src/screens/LoginScreen.tsx", "Formulario de inicio de sesion"],
            ["BoardScreen", "src/screens/BoardScreen.tsx", "Tablero con lista de actividades"],
            ["ActivityDetailScreen", "src/screens/ActivityDetailScreen.tsx", "Detalle con 4 pestanas"],
            ["CreateActivityScreen", "src/screens/CreateActivityScreen.tsx", "Formulario de creacion"],
            ["UsersAdminScreen", "src/screens/UsersAdminScreen.tsx", "CRUD de usuarios (admin)"],
        ],
        [40, 55, 75]
    )

    pdf.subsection_title("9.3 Servicios API (src/api/)")
    pdf.simple_table(
        ["Archivo", "Funciones"],
        [
            ["client.ts", "Instancia Axios, interceptores de auth y manejo de 401"],
            ["auth.ts", "login(email, password) -> POST /auth/login"],
            ["actividades.ts", "list(filters), getOne(id), create(data), update(id, data), updateEstado(id, estado)"],
            ["usuarios.ts", "list(params), getOne(id), create(data), update(id, data), remove(id); trabajadoresApi.assign(), remove()"],
            ["resultados.ts", "list(actividadId), create(actividadId, data)"],
            ["imagenes.ts", "list(actividadId), upload(actividadId, desc), remove(id)"],
        ],
        [35, 135]
    )

    pdf.subsection_title("9.4 Estado y React Query")
    pdf.body_text(
        "El estado del servidor se gestiona con @tanstack/react-query v5."
    )
    pdf.bullet_item("useQuery para datos: queryKey unico por recurso, staleTime de 30 segundos.")
    pdf.bullet_item("useMutation para escrituras: invalidacion de queries en onSuccess.")
    pdf.bullet_item("QueryClient configurado con retry: 1 y staleTime: 30000.")
    pdf.bullet_item("El estado local (UI) se maneja con useState.")

    pdf.subsection_title("9.5 Autenticacion en el cliente")
    pdf.body_text(
        "El AuthContext maneja el ciclo de vida de la sesion:"
    )
    pdf.bullet_item("Al iniciar la app, intenta leer token y usuario de SecureStore (movil) o localStorage (web).")
    pdf.bullet_item("El interceptor de Axios agrega el header Authorization a cada peticion.")
    pdf.bullet_item("Si el servidor responde 401, se limpian token y usuario del storage.")
    pdf.bullet_item("En web se usa localStorage; en movil se usa expo-secure-store.")

    # --- 10. VARIABLES DE ENTORNO ---
    pdf.section_title("10", "Variables de entorno")
    pdf.body_text("Backend (backend/.env):")
    pdf.simple_table(
        ["Variable", "Ejemplo", "Descripcion"],
        [
            ["DATABASE_URL", "postgresql://user:***@host:5432/db", "URL de conexion a PostgreSQL"],
            ["JWT_SECRET", "tu-secreto-aqui", "Secreto para firmar tokens JWT"],
            ["JWT_EXPIRATION", "24h", "Tiempo de expiracion del token"],
            ["PORT", "3000", "Puerto del servidor backend"],
        ],
        [35, 65, 70]
    )
    pdf.info_box("NUNCA incluyas credenciales reales en el codigo fuente ni en documentacion publica.", "warning")

    # --- 11. IMAGENES ---
    pdf.section_title("11", "Imagenes y archivos")
    pdf.body_text(
        "Las imagenes se almacenan en el servidor en la carpeta backend/uploads/."
    )
    pdf.bullet_item("Motor de storage: Multer con diskStorage.")
    pdf.bullet_item("Nombre de archivo: UUID + extension original.")
    pdf.bullet_item("Ruta en BD: /uploads/<filename>.<ext>")
    pdf.bullet_item("Servido estaticamente via: express.static('./uploads') en /uploads.")
    pdf.bullet_item("Formatos permitidos: jpg, jpeg, png, gif, webp.")
    pdf.bullet_item("Tamano maximo: 10 MB.")
    pdf.bullet_item("En el frontend, las imagenes se cargan via: http://localhost:3000/uploads/<filename>.")

    # --- 12. SCRIPTS ---
    pdf.section_title("12", "Scripts disponibles")
    pdf.body_text("Backend (package.json):")
    pdf.simple_table(
        ["Script", "Comando", "Descripcion"],
        [
            ["start:dev", "nest start --watch", "Servidor en modo desarrollo con hot-reload"],
            ["start:prod", "node dist/main", "Servidor en modo produccion"],
            ["build", "nest build", "Compilar TypeScript"],
            ["lint", "oxlint src/ test/", "Ejecutar linter"],
            ["test", "vitest run", "Ejecutar pruebas"],
            ["db:seed", "npx tsx prisma/seed.ts", "Poblar BD con datos iniciales"],
            ["postinstall", "prisma generate", "Generar Prisma Client"],
        ],
        [25, 50, 95]
    )
    pdf.body_text("Frontend (package.json):")
    pdf.simple_table(
        ["Script", "Comando", "Descripcion"],
        [
            ["start", "expo start", "Iniciar Expo"],
            ["android", "expo start --android", "Iniciar en Android"],
            ["ios", "expo start --ios", "Iniciar en iOS"],
            ["web", "expo start --web", "Iniciar en navegador"],
            ["lint", "eslint . --ext .ts,.tsx", "Ejecutar linter"],
        ],
        [25, 50, 95]
    )

    # --- 13. TESTING ---
    pdf.section_title("13", "Testing")
    pdf.body_text(
        "El backend tiene configurado Vitest como framework de pruebas."
    )
    pdf.body_text("Para ejecutar las pruebas:")
    pdf.code_block("cd backend\nnpm test")
    pdf.info_box("Actualmente no hay pruebas unitarias escritas en el proyecto. Vitest esta configurado pero sin tests.", "warning")

    # --- 14. LINTING ---
    pdf.section_title("14", "Linting y calidad")
    pdf.bullet_item("Backend: oxlint (configurado en package.json). Ejecutar con: npm run lint")
    pdf.bullet_item("Frontend: ESLint con plugin TypeScript. Ejecutar con: npm run lint (en mobile/)")
    pdf.bullet_item("TypeScript en ambos proyectos con strict mode habilitado.")
    pdf.bullet_item("No hay Prettier configurado en el proyecto.")

    # --- 15. BUILD ---
    pdf.section_title("15", "Build y despliegue")
    pdf.subsection_title("15.1 Backend - Produccion")
    pdf.code_block(
        "cd backend\n"
        "npm run build\n"
        "npm run start:prod"
    )
    pdf.subsection_title("15.2 Frontend - Desarrollo")
    pdf.code_block("cd mobile\nnpx expo start")
    pdf.subsection_title("15.3 Frontend - Expo Go (movil)")
    pdf.code_block("npx expo start\n# Escanear QR con Expo Go")
    pdf.subsection_title("15.4 Frontend - EAS Build (APK/AAB)")
    pdf.body_text("El proyecto tiene eas.json configurado con 3 perfiles:")
    pdf.simple_table(
        ["Perfil", "Tipo", "Uso"],
        [
            ["development", "developmentClient", "Desarrollo con dev client"],
            ["preview", "apk (interno)", "Vista previa para pruebas internas"],
            ["production", "autoIncrement", "Build de produccion"],
        ],
        [35, 50, 85]
    )
    pdf.code_block(
        "npx eas build --profile preview --platform android\n"
        "npx eas build --profile production --platform android"
    )
    pdf.info_box("EAS Build requiere cuenta de Expo y configuracion de eas.json.", "info")

    # --- 16. SOLUCION DE PROBLEMAS ---
    pdf.section_title("16", "Solucion de problemas")
    pdf.simple_table(
        ["Problema", "Causa probable", "Solucion"],
        [
            ["Backend no inicia", "Puerto 3000 ocupado", "Mata el proceso: kill -9 $(lsof -t -i:3000)"],
            ["Error Prisma", "Schema no sincronizado", "Ejecuta: npx prisma generate && npx prisma db pull"],
            ["Frontend no conecta", "Backend apagado o CORS", "Verifica que backend corra en :3000. CORS esta habilitado."],
            ["Expo no encuentra QR", "Red no compartida", "Verifica que ambos esten en la misma WiFi."],
            ["Error TypeScript", "Tipos desactualizados", "Ejecuta: npx tsc --noEmit en ambos proyectos"],
            ["Imagen no carga", "Ruta incorrecta", "Verifica que uploads/ exista y que el archivo este ahi."],
        ],
        [35, 40, 95]
    )

    # --- 17. LIMITACIONES ---
    pdf.section_title("17", "Limitaciones y pendientes")
    pdf.subsection_title("Funcionalidades incompletas o pendientes")
    pdf.bullet_item("No hay pruebas unitarias ni de integracion escritas (Vitest configurado pero sin tests).")
    pdf.bullet_item("No hay sistema de recuperacion de contrasena.")
    pdf.bullet_item("No hay notificaciones push.")
    pdf.bullet_item("No hay modo offline/caching local de datos.")
    pdf.bullet_item("No hay paginacion en listados (carga todo de una vez).")
    pdf.bullet_item("No hay busqueda de actividades por texto.")
    pdf.bullet_item("No hay exportacion de reportes.")
    pdf.bullet_item("No hay validacion de roles en algunos endpoints de resultados (cualquier usuario autenticado puede crear resultados en cualquier actividad).")
    pdf.bullet_item("CreateActivityScreen usa Alert.alert que no funciona en web (deberia usar window.confirm).")
    pdf.bullet_item("UsersAdminScreen usa Alert.alert que no funciona en web.")
    pdf.bullet_item("La URL de imagenes en ActivityDetailScreen esta hardcodeada a localhost:3000.")
    pdf.bullet_item("No hay configuracion de HTTPS para produccion.")
    pdf.bullet_item("No hay migracion de BD automatizada (usando db pull en vez de migrate).")
    pdf.bullet_item("No hay Prettier configurado para formateo de codigo.")
    pdf.bullet_item("El seed no verifica si los usuarios ya existen (puede fallar en ejecuciones repetidas).")

    # Save
    output_path = os.path.join(OUTPUT_DIR, "MANUAL_DEL_PROGRAMADOR.pdf")
    pdf.output(output_path)
    print(f"Manual del Programador generado: {output_path}")
    return output_path


# ============================================================
# MAIN
# ============================================================

if __name__ == "__main__":
    print("=" * 60)
    print("GENERADOR DE MANUALES PDF")
    print("=" * 60)
    user_pdf = generate_user_manual()
    print()
    prog_pdf = generate_programmer_manual()
    print()
    print("=" * 60)
    print("ARCHIVOS GENERADOS:")
    print(f"  1. {user_pdf}")
    print(f"  2. {prog_pdf}")
    print("=" * 60)
