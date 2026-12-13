package ar.com.vidrieraemprendedores.service;

import ar.com.vidrieraemprendedores.models.Emprendedor;
import ar.com.vidrieraemprendedores.models.FotoPerfil;
import ar.com.vidrieraemprendedores.models.Producto;
import ar.com.vidrieraemprendedores.models.Rol;
import ar.com.vidrieraemprendedores.repository.EmprendedorRepository;
import ar.com.vidrieraemprendedores.repository.FotoPerfilRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import java.util.Optional;

import java.util.Base64;
import java.util.List;

@Service
@RequiredArgsConstructor
public class EmprendedorService implements IEmprendedorService {

    private final EmprendedorRepository emprendedorRepository;
    private final PasswordEncoder passwordEncoder;
    private final IProductoService productoService;
    private final FotoPerfilRepository fotoPerfilRepository;

    // ✅ 1. PARA LA VISTA PÚBLICA: Solo emprendedores ACTIVOS
    @Override
    public List<Emprendedor> listarEmprendedoresActivos() {
        return emprendedorRepository.findAll().stream()
                .filter(e -> e.getRol() == Rol.ROLE_EMPRENDEDOR && "ACTIVO".equalsIgnoreCase(e.getEstado()))
                .toList();
    }

    // ✅ 2. PARA EL PANEL DE ADMIN: Todos los emprendedores
    @Override
    public List<Emprendedor> listarTodosLosEmprendedores() {
        return emprendedorRepository.findAll().stream()
                .filter(e -> e.getRol() == Rol.ROLE_EMPRENDEDOR)
                .toList();
    }

    // ✅ 3. SEGURIDAD EN EL PERFIL PÚBLICO
@Override
public Optional<Emprendedor> obtenerPerfilPublico(Long id) {
    Optional<Emprendedor> perfil = emprendedorRepository.findById(id)
            .filter(emp -> emp.getRol() == Rol.ROLE_EMPRENDEDOR)
            .filter(emp -> "ACTIVO".equalsIgnoreCase(emp.getEstado()));

    if (perfil.isEmpty()) {
        System.out.println("Emprendedor no encontrado o no disponible públicamente para id: " + id);
    }

    return perfil;
}
    @Override
    public Emprendedor buscarPorId(Long id) {
        return emprendedorRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Emprendedor no encontrado con el ID: " + id));
    }

    @Override
    public Emprendedor guardarEmprendedor(Emprendedor emprendedor) {
        if (emprendedor.getPassword() != null && !emprendedor.getPassword().isEmpty()) {
            emprendedor.setPassword(passwordEncoder.encode(emprendedor.getPassword()));
        } else {
            throw new RuntimeException("La contraseña es obligatoria");
        }
        
        if (emprendedor.getEstado() == null || emprendedor.getEstado().isEmpty()) {
            emprendedor.setEstado("ACTIVO");
        }
        
        return emprendedorRepository.save(emprendedor);
    }

    @Override
    @Transactional
    public Emprendedor guardarEmprendedorSinReencriptar(Emprendedor emprendedor) {
        return emprendedorRepository.save(emprendedor);
    }

    @Override
    @Transactional
    public Emprendedor actualizarDatosAdministrador(Long id, String nombreCompleto, String email) {
        Emprendedor admin = emprendedorRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Emprendedor no encontrado con el ID: " + id));

        if (nombreCompleto == null || nombreCompleto.isBlank() || email == null || email.isBlank()) {
            throw new RuntimeException("El nombre y el email son obligatorios");
        }

        String emailNormalizado = email.trim().toLowerCase();
        emprendedorRepository.findByEmail(emailNormalizado).ifPresent(otro -> {
            if (!otro.getId().equals(id)) {
                throw new RuntimeException("Ya existe un usuario registrado con el email: " + emailNormalizado);
            }
        });

        admin.setNombreCompleto(nombreCompleto.trim());
        admin.setEmail(emailNormalizado);
        return emprendedorRepository.save(admin);
    }

    // ✅ CORREGIDO: Borrado en cascada
    @Override
    @Transactional
    public void eliminarEmprendedor(Long id) {
        Emprendedor emprendedor = emprendedorRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("No se puede eliminar. Emprendedor no encontrado con el ID: " + id));

        if (emprendedor.getRol() == Rol.ROLE_SUPER_ADMIN) {
            throw new RuntimeException("No se puede eliminar al Super Administrador");
        }

        List<Producto> productos = productoService.listarPorEmprendedor(id);
        for (Producto p : productos) {
            productoService.eliminarProducto(p.getId());
        }

        emprendedorRepository.deleteById(id);
    }

    @Override
    public long contarEmprendedores() {
        return emprendedorRepository.countByRol(Rol.ROLE_EMPRENDEDOR);
    }

    @Override
    public List<Emprendedor> listarAdministradores() {
        return emprendedorRepository.findAll().stream()
                .filter(e -> e.getRol() == Rol.ROLE_ADMIN || e.getRol() == Rol.ROLE_SUPER_ADMIN)
                .toList();
    }

    @Override
    @Transactional
    public void cambiarEstado(Long id, String nuevoEstado) {
        Emprendedor emprendedor = emprendedorRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Emprendedor no encontrado con el ID: " + id));

        emprendedor.setEstado(nuevoEstado);
        emprendedorRepository.save(emprendedor);
    }

    @Override
    @Transactional
    public Emprendedor crearAdministrador(String nombre, String email, String passwordPlano) {
        if (emprendedorRepository.findByEmail(email).isPresent()) {
            throw new RuntimeException("Ya existe un usuario registrado con el email: " + email);
        }

        Emprendedor nuevoAdmin = new Emprendedor();
        nuevoAdmin.setNombreCompleto(nombre);
        nuevoAdmin.setEmail(email);
        nuevoAdmin.setPassword(passwordEncoder.encode(passwordPlano));
        nuevoAdmin.setRol(Rol.ROLE_ADMIN);
        nuevoAdmin.setEstado("ACTIVO");

        return emprendedorRepository.save(nuevoAdmin);
    }

    @Override
    public long contarAdministradores() {
        return emprendedorRepository.countByRol(Rol.ROLE_ADMIN);
    }

    // ✅ NUEVO: Actualizar perfil del emprendedor logueado
    @Override
    @Transactional
    public void actualizarPerfil(Long id, java.util.Map<String, String> datos) {
        Emprendedor emp = buscarPorId(id);
        
        if (datos.get("nombreCompleto") != null && !datos.get("nombreCompleto").isBlank()) {
            emp.setNombreCompleto(datos.get("nombreCompleto").trim());
        }
        if (datos.get("nombreEmprendimiento") != null && !datos.get("nombreEmprendimiento").isBlank()) {
            emp.setNombreEmprendimiento(datos.get("nombreEmprendimiento").trim());
        }
        if (datos.get("descripcion") != null) {
            emp.setDescripcion(datos.get("descripcion").trim());
        }
        if (datos.get("telefono") != null && !datos.get("telefono").isBlank()) {
            emp.setTelefono(datos.get("telefono").trim());
        }
        if (datos.get("instagram") != null) {
            emp.setInstagram(datos.get("instagram").trim());
        }
        
        emprendedorRepository.save(emp);
    }

    // ✅ NUEVO: Crear emprendedor con foto (usado por el admin)
    @Override
    @Transactional
    public Emprendedor crearEmprendedorConFoto(String nombreCompleto, String nombreEmprendimiento,
            String email, String telefono, String password, String descripcion,
            String estado, String rol, MultipartFile foto) {

        String emailNormalizado = email.trim().toLowerCase();
        if (emprendedorRepository.findByEmail(emailNormalizado).isPresent()) {
            throw new RuntimeException("Ya existe un usuario con el email: " + emailNormalizado);
        }

        Emprendedor emp = new Emprendedor();
        emp.setNombreCompleto(nombreCompleto.trim());
        emp.setNombreEmprendimiento(nombreEmprendimiento.trim());
        emp.setEmail(emailNormalizado);
        emp.setTelefono(telefono);
        emp.setDescripcion(descripcion);
        emp.setEstado(estado);
        emp.setRol(Rol.valueOf(rol));
        emp.setPassword(passwordEncoder.encode(password));

        Emprendedor guardado = emprendedorRepository.save(emp);

        // ✅ Guardar la foto en MongoDB
        if (foto != null && !foto.isEmpty()) {
            if (foto.getSize() > 2 * 1024 * 1024) {
                throw new RuntimeException("La imagen no debe superar 2MB");
            }
            String contentType = foto.getContentType();
            if (contentType == null || !contentType.startsWith("image/")) {
                throw new RuntimeException("Solo se permiten imágenes (JPG, PNG o WEBP)");
            }
            try {
                FotoPerfil fotoPerfil = new FotoPerfil();
                fotoPerfil.setEmprendedorId(guardado.getId());
                fotoPerfil.setContentType(contentType);
                fotoPerfil.setTamaño(foto.getSize());
                String base64 = "data:" + contentType + ";base64," +
                        Base64.getEncoder().encodeToString(foto.getBytes());
                fotoPerfil.setImagenBase64(base64);
                fotoPerfilRepository.save(fotoPerfil);
            } catch (Exception e) {
                throw new RuntimeException("Error al procesar la imagen: " + e.getMessage());
            }
        }

        return guardado;
    }
}