package ar.com.vidrieraemprendedores.service;

import ar.com.vidrieraemprendedores.dto.CrearProductoDTO; 
import ar.com.vidrieraemprendedores.dto.ProductoDTO;
import ar.com.vidrieraemprendedores.models.Categoria;
import ar.com.vidrieraemprendedores.models.Emprendedor;
import ar.com.vidrieraemprendedores.models.FotoProducto;
import ar.com.vidrieraemprendedores.models.Producto;
import ar.com.vidrieraemprendedores.repository.CategoriaRepository;
import ar.com.vidrieraemprendedores.repository.EmprendedorRepository;
import ar.com.vidrieraemprendedores.repository.FotoProductoRepository;
import ar.com.vidrieraemprendedores.repository.ProductoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Base64;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProductoService implements IProductoService {

    private final ProductoRepository productoRepository;
    private final CategoriaRepository categoriaRepository;
    private final EmprendedorRepository emprendedorRepository;
    private final FotoProductoRepository fotoProductoRepository;

    @Override
    public List<Producto> listarProductos() {
        return productoRepository.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductoDTO> obtenerCatalogoPublico() {
        return productoRepository.findAll().stream()
            .filter(p -> p.getEmprendedor() != null 
                 && "ACTIVO".equalsIgnoreCase(p.getEmprendedor().getEstado())
                 && "APROBADO".equalsIgnoreCase(p.getEstado()))
            .map(this::convertirADTO)
            .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProductoDTO> listarTodosLosProductos() {
        return productoRepository.findAll().stream()
            .map(this::convertirADTO)
            .collect(Collectors.toList());
    }

    @Override
    public List<Categoria> listarCategorias() {
        return categoriaRepository.findAll();
    }

    @Override
    public List<Producto> listarPorEmprendedor(Long emprendedorId) {
        return productoRepository.findByEmprendedorId(emprendedorId);
    }

    @Override
    public Producto buscarPorId(Long id) {
        return productoRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Producto no encontrado con el ID: " + id));
    }

    @Override
    public Producto guardarProducto(Producto producto) {
        return productoRepository.save(producto);
    }

    @Override
    @Transactional
    public Producto guardarProductoConFoto(String nombre, String descripcion, Double precio,
                                           Long idCategoria, Long idEmprendedor, MultipartFile foto) {
        Producto producto = new Producto();
        producto.setNombre(nombre);
        producto.setDescripcion(descripcion);
        producto.setPrecio(precio);   // ✅ NUEVA LÍNEA — antes se perdía

        Categoria cat = categoriaRepository.findById(idCategoria)
                .orElseThrow(() -> new RuntimeException("Categoría no encontrada con el ID: " + idCategoria));
        producto.setCategoria(cat);

        Emprendedor emp = emprendedorRepository.findById(idEmprendedor)
                .orElseThrow(() -> new RuntimeException("Emprendedor no encontrado con el ID: " + idEmprendedor));
        producto.setEmprendedor(emp);
        // ⚠️ Sin setEstado(): el @PrePersist lo deja en "PENDIENTE" → entra a moderación ✔

        Producto guardado = productoRepository.save(producto);

        if (foto != null && !foto.isEmpty()) {
            try {
                FotoProducto fotoMongo = new FotoProducto();
                fotoMongo.setProductoId(guardado.getId());
                String base64 = "data:" + foto.getContentType() + ";base64," +
                                Base64.getEncoder().encodeToString(foto.getBytes());
                fotoMongo.setImagenBase64(base64);
                fotoProductoRepository.save(fotoMongo);
            } catch (IOException e) {
                throw new RuntimeException("Error al procesar el archivo de imagen", e);
            }
        }
        return guardado;
    }

    @Override
    @Transactional
    public void eliminarProducto(Long id) {
        if (!productoRepository.existsById(id)) {
            throw new RuntimeException("No se puede eliminar. Producto no encontrado con el ID: " + id);
        }
        
        fotoProductoRepository.deleteByProductoId(id);
        productoRepository.deleteById(id);
    }

    // --- NUEVAS IMPLEMENTACIONES PARA DASHBOARDS ---

    @Override
    public long contarProductos() {
        return productoRepository.count();
    }

    @Override
    public long contarPendientes() {
        return productoRepository.countByEstado("PENDIENTE");
    }

    @Override
    @Transactional
    public void cambiarEstadoProducto(Long productoId, String nuevoEstado, String motivoRechazo) {
        Producto producto = buscarPorId(productoId);
        producto.setEstado(nuevoEstado.toUpperCase());
        producto.setMotivoRechazo(motivoRechazo);
        productoRepository.save(producto);
    }

    @Override
    public long contarProductosPorEmprendedor(Long emprendedorId) {
        return productoRepository.countByEmprendedorId(emprendedorId);
    }

    @Override
    public boolean perteneceAEmprendedor(Long productoId, Long emprendedorId) {
        Producto producto = buscarPorId(productoId);
        return producto.getEmprendedor() != null && producto.getEmprendedor().getId().equals(emprendedorId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductoDTO> obtenerPorEmprendedor(Long emprendedorId) {
        List<Producto> productos = productoRepository.findByEmprendedorId(emprendedorId);
        return productos.stream().map(this::convertirADTO).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public ProductoDTO crearProductoParaEmprendedor(ProductoDTO productoDTO, Long emprendedorId) {
        Producto producto = new Producto();
        producto.setNombre(productoDTO.getNombre());
        producto.setDescripcion(productoDTO.getDescripcion());
        producto.setEstado("PENDIENTE");

        if (productoDTO.getIdCategoria() != null) {
            Categoria cat = categoriaRepository.findById(productoDTO.getIdCategoria())
                    .orElseThrow(() -> new RuntimeException("Categoría no encontrada"));
            producto.setCategoria(cat);
        }

        Emprendedor emp = emprendedorRepository.findById(emprendedorId)
                .orElseThrow(() -> new RuntimeException("Emprendedor no encontrado"));
        producto.setEmprendedor(emp);

        Producto guardado = productoRepository.save(producto);
        return convertirADTO(guardado);
    }

    @Override
    @Transactional
    public ProductoDTO actualizarProducto(Long id, ProductoDTO productoDTO) {
        Producto producto = buscarPorId(id);
        producto.setNombre(productoDTO.getNombre());
        producto.setDescripcion(productoDTO.getDescripcion());

        if (productoDTO.getIdCategoria() != null) {
            Categoria cat = categoriaRepository.findById(productoDTO.getIdCategoria())
                    .orElseThrow(() -> new RuntimeException("Categoría no encontrada"));
            producto.setCategoria(cat);
        }

        Producto actualizado = productoRepository.save(producto);
        return convertirADTO(actualizado);
    }

    // ✅ NUEVO MÉTODO AGREGADO: Crear producto desde DTO
    @Override
    @Transactional
    public Producto crearProductoDesdeDTO(CrearProductoDTO dto) {
        // 1. Buscar la categoría por su ID
        Categoria categoria = categoriaRepository.findById(dto.getCategoriaId())
                .orElseThrow(() -> new RuntimeException("No se encontró la categoría con ID: " + dto.getCategoriaId()));

        // 2. Buscar el emprendedor por su ID
        Emprendedor emprendedor = emprendedorRepository.findById(dto.getEmprendedorId())
                .orElseThrow(() -> new RuntimeException("No se encontró el emprendedor con ID: " + dto.getEmprendedorId()));

        // 3. Crear y configurar la entidad Producto
        Producto producto = new Producto();
        producto.setNombre(dto.getNombre());
        producto.setDescripcion(dto.getDescripcion());
        producto.setPrecio(dto.getPrecio());
        producto.setUrlImagen(dto.getImagenUrl()); // Guarda el Base64 o URL de la imagen
        producto.setCategoria(categoria);
        producto.setEmprendedor(emprendedor);

        // El estado "DISPONIBLE" se asigna automáticamente gracias a @PrePersist en la entidad Producto

        // 4. Guardar en la base de datos
        return productoRepository.save(producto);
    }

    // Helper privado para mapear entidad a DTO incluyendo MongoDB de forma segura
    private ProductoDTO convertirADTO(Producto producto) {
        ProductoDTO dto = new ProductoDTO();
        dto.setId(producto.getId());
        dto.setNombre(producto.getNombre());
        dto.setDescripcion(producto.getDescripcion());
        dto.setPrecio(producto.getPrecio());
        dto.setEstado(producto.getEstado());
        dto.setDestacado(producto.isDestacado());
        dto.setMotivoRechazo(producto.getMotivoRechazo());

        if (producto.getEmprendedor() != null) {
            dto.setIdEmprendedor(producto.getEmprendedor().getId());
            dto.setNombreEmprendedor(producto.getEmprendedor().getNombreEmprendimiento());
        }

        if (producto.getCategoria() != null) {
            dto.setIdCategoria(producto.getCategoria().getId());
            dto.setNombreCategoria(producto.getCategoria().getNombre());
        }

        // Bloque defensivo frente a fallos de MongoDB
        try {
            List<FotoProducto> fotosMongo = fotoProductoRepository.findByProductoId(producto.getId());
            dto.setFotos(fotosMongo);

            if (!fotosMongo.isEmpty()) {
                dto.setFotoPrincipal(fotosMongo.get(0));
            }
        } catch (Exception e) {
            System.err.println("Advertencia: No se pudieron cargar las fotos desde MongoDB para el producto " 
                    + producto.getId() + ". Causa: " + e.getMessage());
            
            dto.setFotos(List.of());
            dto.setFotoPrincipal(null);
        }

        return dto;
    }

    @Override
    @Transactional
    public Producto actualizarProductoDesdeDTO(Long id, CrearProductoDTO dto) {
        Producto producto = buscarPorId(id);
        producto.setNombre(dto.getNombre());
        producto.setDescripcion(dto.getDescripcion());
        producto.setPrecio(dto.getPrecio());
        if (dto.getImagenUrl() != null && !dto.getImagenUrl().isBlank()) {
            producto.setUrlImagen(dto.getImagenUrl());
        }
        if (dto.getCategoriaId() != null) {
            Categoria cat = categoriaRepository.findById(dto.getCategoriaId())
                    .orElseThrow(() -> new RuntimeException("Categoría no encontrada"));
            producto.setCategoria(cat);
        }
        // Al editar, vuelve a moderación (regla de negocio):
        producto.setEstado("PENDIENTE");
            producto.setMotivoRechazo(null);   
        return productoRepository.save(producto);
    }

    @Override
    public List<ProductoDTO> obtenerProductosAprobadosPorEmprendedor(Long emprendedorId) {
        return productoRepository.findByEmprendedorId(emprendedorId).stream()
                .filter(p -> "APROBADO".equalsIgnoreCase(p.getEstado()))
                .map(this::convertirADTO)
                .toList();
    }

    @Override
    public List<ProductoDTO> listarPorCategoria(Long categoriaId) {
        return productoRepository.findByCategoriaId(categoriaId).stream()
                .map(this::convertirADTO)
                .toList();

    }
    @Override
@Transactional
public ProductoDTO actualizarDestacado(Long id, boolean destacado) {
    Producto producto = productoRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Producto no encontrado con id: " + id));
    producto.setDestacado(destacado);
    Producto guardado = productoRepository.save(producto);
    return convertirADTO(guardado); // o el método de mapeo que uses en tu servicio
}

}