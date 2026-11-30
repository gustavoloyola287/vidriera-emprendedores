package ar.com.vidrieraemprendedores.controller;

import ar.com.vidrieraemprendedores.dto.EmprendedorDashboardStatsDTO;
import ar.com.vidrieraemprendedores.dto.ProductoDTO;
import ar.com.vidrieraemprendedores.models.Emprendedor;
import ar.com.vidrieraemprendedores.models.FotoPerfil;
import ar.com.vidrieraemprendedores.repository.FotoPerfilRepository;
import ar.com.vidrieraemprendedores.service.IEmprendedorService;
import ar.com.vidrieraemprendedores.service.IProductoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Base64;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/emprendedor")
@RequiredArgsConstructor
public class EmprendedorDashboardController {

    private final IProductoService productoService;
    private final IEmprendedorService emprendedorService; // ✅ AGREGADO
    private final FotoPerfilRepository fotoPerfilRepository; // ✅ AGREGADO

    // 1. Obtener estadísticas para las tarjetitas superiores del Dashboard
    @GetMapping("/stats")
    public ResponseEntity<EmprendedorDashboardStatsDTO> getStats(@AuthenticationPrincipal Emprendedor emprendedor) {
        long cantidadActual = productoService.contarProductosPorEmprendedor(emprendedor.getId());

        EmprendedorDashboardStatsDTO stats = new EmprendedorDashboardStatsDTO();
        stats.setTotalProductos(cantidadActual);
        stats.setMaxProductosPermitidos(15);
        stats.setVisitasTotales(0);
        stats.setConsultasRecibidas(0);
        stats.setConsultasSinLeer(0);

        return ResponseEntity.ok(stats);
    }

    // 2. Obtener mis productos (del emprendedor autenticado)
    @GetMapping("/mis-productos")
    public ResponseEntity<List<ProductoDTO>> getMisProductos(@AuthenticationPrincipal Emprendedor emprendedor) {
        List<ProductoDTO> productos = productoService.obtenerPorEmprendedor(emprendedor.getId());
        return ResponseEntity.ok(productos);
    }

    // 3. Crear un nuevo producto con la validación de MÁXIMO 15 PRODUCTOS
    @PostMapping("/productos")
    public ResponseEntity<?> crearProducto(
            @AuthenticationPrincipal Emprendedor emprendedor,
            @RequestBody ProductoDTO productoDTO) {

        long cantidadActual = productoService.contarProductosPorEmprendedor(emprendedor.getId());

        if (cantidadActual >= 15) {
            return ResponseEntity
                    .status(HttpStatus.BAD_REQUEST)
                    .body("Límite alcanzado: Un emprendedor no puede publicar más de 15 productos.");
        }

        ProductoDTO nuevoProducto = productoService.crearProductoParaEmprendedor(productoDTO, emprendedor.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoProducto);
    }

    // 4. Modificar un producto propio
    @PutMapping("/productos/{id}")
    public ResponseEntity<?> editarProducto(
            @AuthenticationPrincipal Emprendedor emprendedor,
            @PathVariable Long id,
            @RequestBody ProductoDTO productoDTO) {

        if (!productoService.perteneceAEmprendedor(id, emprendedor.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("No tenés permiso para modificar este producto.");
        }

        ProductoDTO productoEditado = productoService.actualizarProducto(id, productoDTO);
        return ResponseEntity.ok(productoEditado);
    }

    // 5. Dar de baja (eliminar) un producto propio
    @DeleteMapping("/productos/{id}")
    public ResponseEntity<?> eliminarProducto(
            @AuthenticationPrincipal Emprendedor emprendedor,
            @PathVariable Long id) {

        if (!productoService.perteneceAEmprendedor(id, emprendedor.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("No tenés permiso para eliminar este producto.");
        }

        productoService.eliminarProducto(id);
        return ResponseEntity.noContent().build();
    }

    // 6. Obtener mi perfil (para cargar los datos en el formulario)
    @GetMapping("/perfil")
    public ResponseEntity<Map<String, Object>> getMiPerfil(@AuthenticationPrincipal Emprendedor emprendedor) {
        Map<String, Object> perfil = Map.of(
            "id", emprendedor.getId(),
            "nombreCompleto", emprendedor.getNombreCompleto() != null ? emprendedor.getNombreCompleto() : "",
            "nombreEmprendimiento", emprendedor.getNombreEmprendimiento() != null ? emprendedor.getNombreEmprendimiento() : "",
            "descripcion", emprendedor.getDescripcion() != null ? emprendedor.getDescripcion() : "",
            "email", emprendedor.getEmail(),
            "telefono", emprendedor.getTelefono() != null ? emprendedor.getTelefono() : "",
            "instagram", emprendedor.getInstagram() != null ? emprendedor.getInstagram() : ""
        );
        return ResponseEntity.ok(perfil);
    }

    // 7. Actualizar mi perfil
    @PutMapping("/perfil")
    public ResponseEntity<?> actualizarPerfil(
            @AuthenticationPrincipal Emprendedor emprendedor,
            @RequestBody Map<String, String> datos) {
        try {
            emprendedorService.actualizarPerfil(emprendedor.getId(), datos);
            return ResponseEntity.ok(Map.of("message", "Perfil actualizado correctamente"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // 8. Subir foto de perfil
    @PostMapping("/perfil/foto")
    public ResponseEntity<?> subirFotoPerfil(
            @AuthenticationPrincipal Emprendedor emprendedor,
            @RequestParam("foto") MultipartFile foto) {

        try {
            // Validaciones
            if (foto.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "El archivo está vacío"));
            }

            if (foto.getSize() > 2 * 1024 * 1024) {
                return ResponseEntity.badRequest().body(Map.of("error", "La imagen no debe superar 2MB"));
            }

            String contentType = foto.getContentType();
            if (contentType == null || !contentType.startsWith("image/")) {
                return ResponseEntity.badRequest().body(Map.of("error", "Solo se permiten imágenes"));
            }

            // Buscar si ya existe una foto para este emprendedor y borrarla
            FotoPerfil existente = fotoPerfilRepository.findByEmprendedorId(emprendedor.getId()).orElse(null);
            if (existente != null) {
                fotoPerfilRepository.delete(existente);
            }

            // Crear nueva foto
            FotoPerfil fotoPerfil = new FotoPerfil();
            fotoPerfil.setEmprendedorId(emprendedor.getId());
            fotoPerfil.setContentType(contentType);
            fotoPerfil.setTamaño(foto.getSize());

            String base64 = "data:" + contentType + ";base64," +
                            Base64.getEncoder().encodeToString(foto.getBytes());
            fotoPerfil.setImagenBase64(base64);

            fotoPerfilRepository.save(fotoPerfil);

            return ResponseEntity.ok(Map.of("message", "Foto de perfil actualizada", "url", base64));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Error al procesar la imagen: " + e.getMessage()));
        }
    }

    // 9. Obtener foto de perfil
    @GetMapping("/perfil/foto")
    public ResponseEntity<?> obtenerFotoPerfil(@AuthenticationPrincipal Emprendedor emprendedor) {
        FotoPerfil foto = fotoPerfilRepository.findByEmprendedorId(emprendedor.getId()).orElse(null);
        if (foto == null) {
            return ResponseEntity.ok(Map.of("url", ""));
        }
        return ResponseEntity.ok(Map.of("url", foto.getImagenBase64(), "contentType", foto.getContentType()));
    }
}