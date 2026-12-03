package ar.com.vidrieraemprendedores.controller;

import ar.com.vidrieraemprendedores.models.Emprendedor;
import ar.com.vidrieraemprendedores.models.Resena;

import ar.com.vidrieraemprendedores.service.IResenaService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/resenas")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:5173")
public class ResenaController {

    private final IResenaService resenaService;

    // 1. Crear reseña (público)
    @PostMapping
    public ResponseEntity<?> crearResena(@RequestBody Map<String, Object> datos) {
        try {
            Long productoId = Long.valueOf(datos.get("productoId").toString());
            String nombreCliente = (String) datos.get("nombreCliente");
            String emailCliente = (String) datos.get("emailCliente");
            Integer puntuacion = Integer.valueOf(datos.get("puntuacion").toString());
            String comentario = (String) datos.get("comentario");

            Resena resena = resenaService.crearResena(productoId, nombreCliente, emailCliente, puntuacion, comentario);
            return ResponseEntity.status(HttpStatus.CREATED).body(resena);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // 2. Obtener reseñas de un emprendedor (público)
    @GetMapping("/emprendedor/{emprendedorId}")
    public ResponseEntity<List<Resena>> obtenerResenasPorEmprendedor(@PathVariable Long emprendedorId) {
        return ResponseEntity.ok(resenaService.obtenerResenasPorEmprendedor(emprendedorId));
    }

    // 3. Obtener estadísticas (promedio y total)
    @GetMapping("/emprendedor/{emprendedorId}/estadisticas")
    public ResponseEntity<Map<String, Object>> obtenerEstadisticas(@PathVariable Long emprendedorId) {
        return ResponseEntity.ok(resenaService.obtenerEstadisticas(emprendedorId));
    }

    // 4. Responder reseña (emprendedor autenticado)
    @PutMapping("/{resenaId}/respuesta")
    public ResponseEntity<?> responderResena(
            @PathVariable Long resenaId,
            @RequestBody Map<String, String> datos,
            @AuthenticationPrincipal Emprendedor emprendedor) {
        try {
            String respuesta = datos.get("respuesta");
            Resena resena = resenaService.responderResena(resenaId, respuesta, emprendedor.getId());
            return ResponseEntity.ok(resena);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // 5. Obtener mis reseñas (emprendedor autenticado)
    @GetMapping("/mis-resenas")
    public ResponseEntity<List<Resena>> obtenerMisResenas(@AuthenticationPrincipal Emprendedor emprendedor) {
        return ResponseEntity.ok(resenaService.obtenerMisResenas(emprendedor.getId()));
    }
}