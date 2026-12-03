package ar.com.vidrieraemprendedores.service;

import ar.com.vidrieraemprendedores.models.Emprendedor;
import ar.com.vidrieraemprendedores.models.Producto;
import ar.com.vidrieraemprendedores.models.Resena;
import ar.com.vidrieraemprendedores.repository.ProductoRepository;
import ar.com.vidrieraemprendedores.repository.ResenaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ResenaService implements IResenaService {

    private final ResenaRepository resenaRepository;
    private final ProductoRepository productoRepository;

    @Override
    @Transactional
    public Resena crearResena(Long productoId, String nombreCliente, String emailCliente,
                              Integer puntuacion, String comentario) {
        Producto producto = productoRepository.findById(productoId)
                .orElseThrow(() -> new RuntimeException("Producto no encontrado"));

        Emprendedor emprendedor = producto.getEmprendedor();

        Resena resena = new Resena();
        resena.setProducto(producto);
        resena.setEmprendedor(emprendedor);
        resena.setNombreCliente(nombreCliente);
        resena.setEmailCliente(emailCliente);
        resena.setPuntuacion(puntuacion);
        resena.setComentario(comentario);
        resena.setAprobada(true);

        return resenaRepository.save(resena);
    }

    @Override
    public List<Resena> obtenerResenasPorEmprendedor(Long emprendedorId) {
        return resenaRepository.findByEmprendedorIdOrderByFechaDesc(emprendedorId);
    }

    @Override
    public Map<String, Object> obtenerEstadisticas(Long emprendedorId) {
        Double promedio = resenaRepository.calcularPromedioPorEmprendedor(emprendedorId);
        Long total = resenaRepository.contarResenasPorEmprendedor(emprendedorId);

        Map<String, Object> stats = new HashMap<>();
        stats.put("promedio", promedio != null ? promedio : 0.0);
        stats.put("totalResenas", total != null ? total : 0);
        return stats;
    }

    @Override
    @Transactional
    public Resena responderResena(Long resenaId, String respuesta, Long emprendedorId) {
        Resena resena = resenaRepository.findById(resenaId)
                .orElseThrow(() -> new RuntimeException("Reseña no encontrada"));

        if (!resena.getEmprendedor().getId().equals(emprendedorId)) {
            throw new RuntimeException("No tenés permiso para responder esta reseña");
        }

        resena.setRespuestaEmprendedor(respuesta);
        resena.setFechaRespuesta(LocalDateTime.now());

        return resenaRepository.save(resena);
    }

    @Override
    public List<Resena> obtenerMisResenas(Long emprendedorId) {
        return resenaRepository.findByEmprendedorIdOrderByFechaDesc(emprendedorId);
    }
}