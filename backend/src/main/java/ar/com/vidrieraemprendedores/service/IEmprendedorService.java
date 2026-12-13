package ar.com.vidrieraemprendedores.service;

import ar.com.vidrieraemprendedores.models.Emprendedor;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.web.multipart.MultipartFile;

public interface IEmprendedorService {
    
    // ✅ 1. Métodos nuevos para separar lógica pública y de administración
    List<Emprendedor> listarEmprendedoresActivos();
    List<Emprendedor> listarTodosLosEmprendedores();
    Optional<Emprendedor> obtenerPerfilPublico(Long id);

    // ✅ 2. Métodos originales de gestión
    Emprendedor buscarPorId(Long id);
    Emprendedor guardarEmprendedor(Emprendedor emprendedor);
    Emprendedor guardarEmprendedorSinReencriptar(Emprendedor emprendedor);
    Emprendedor actualizarDatosAdministrador(Long id, String nombreCompleto, String email);
    void eliminarEmprendedor(Long id);
    void cambiarEstado(Long id, String nuevoEstado);
    
    // ✅ 3. Métricas y listados específicos
    long contarEmprendedores();
    long contarAdministradores();
    List<Emprendedor> listarAdministradores();
    Emprendedor crearAdministrador(String nombre, String email, String passwordPlano);

    Emprendedor crearEmprendedorConFoto(String nombreCompleto, String nombreEmprendimiento,
        String email, String telefono, String password, String descripcion,
        String estado, String rol, MultipartFile foto);

    void actualizarPerfil(Long id, Map<String, String> datos);
}