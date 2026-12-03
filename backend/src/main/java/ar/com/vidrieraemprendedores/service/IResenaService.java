package ar.com.vidrieraemprendedores.service;

import ar.com.vidrieraemprendedores.models.Resena;

import java.util.List;
import java.util.Map;

public interface IResenaService {

    Resena crearResena(Long productoId, String nombreCliente, String emailCliente,
                       Integer puntuacion, String comentario);

    List<Resena> obtenerResenasPorEmprendedor(Long emprendedorId);

    Map<String, Object> obtenerEstadisticas(Long emprendedorId);

    Resena responderResena(Long resenaId, String respuesta, Long emprendedorId);

    List<Resena> obtenerMisResenas(Long emprendedorId);
}