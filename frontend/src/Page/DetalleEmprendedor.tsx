import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { resolverEmprendedorId } from "../utils/idHelper";
import { productoService, type FotoProducto } from "../services/productoService";
import { type Emprendedor } from "../types/Emprendedor";
import type { Producto } from "../types/Producto";
import { CheckCircle2, AlertTriangle, XCircle, Camera, Globe, MessageCircle, Loader2 } from "lucide-react";

export function DetalleEmprendedor() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [emprendedor, setEmprendedor] = useState<Emprendedor | null>(null);
    const [productos, setProductos] = useState<Producto[]>([]);
    const [error, setError] = useState("");
    const [cargando, setCargando] = useState(true);

    // Estados para el modal de galería
    const [productoSeleccionado, setProductoSeleccionado] = useState<Producto | null>(null);
    const [fotosGaleria, setFotosGaleria] = useState<FotoProducto[]>([]);
    const [cargandoGaleria, setCargandoGaleria] = useState(false);

    // ✅ Estados para reseñas REALES
    const [nuevaCalificacion, setNuevaCalificacion] = useState(5);
    const [nuevoComentario, setNuevoComentario] = useState("");
    const [nuevoNombre, setNuevoNombre] = useState("");
    const [nuevoEmail, setNuevoEmail] = useState("");
    const [enviandoResena, setEnviandoResena] = useState(false);

    const [resenas, setResenas] = useState<any[]>([]);
    const [estadisticas, setEstadisticas] = useState({ promedio: 0, totalResenas: 0 });

    // Toast
    const [toastInfo, setToastInfo] = useState<{
        visible: boolean;
        mensaje: string;
        tipo: 'success' | 'warning' | 'danger';
    }>({
        visible: false,
        mensaje: '',
        tipo: 'success'
    });

    const mostrarToast = (mensaje: string, tipo: 'success' | 'warning' | 'danger' = 'success') => {
        setToastInfo({ visible: true, mensaje, tipo });
        setTimeout(() => {
            setToastInfo(prev => ({ ...prev, visible: false }));
        }, 4000);
    };

    useEffect(() => {
        const idEmprendedor = resolverEmprendedorId(id);
        if (!idEmprendedor) {
            setError("Identificador de emprendedor no válido");
            setCargando(false);
            return;
        }

        const cargarDatos = async () => {
            setCargando(true);
            try {
                // 1. Datos del Emprendedor
                const resEmprendedor = await fetch(`http://localhost:8080/api/emprendedores/${idEmprendedor}`);
                if (!resEmprendedor.ok) {
                    throw new Error("No se pudo obtener el emprendedor");
                }
                const datosEmprendedor: Emprendedor = await resEmprendedor.json();
                setEmprendedor(datosEmprendedor);

                // 2. Productos
                const listaProductos = await productoService.getByEmprendedor(idEmprendedor);

                // 3. Enriquecer con foto principal
                const productosConFoto = await Promise.all(
                    listaProductos.map(async (prod) => {
                        if (!prod.id) return prod;
                        try {
                            const fotos = await productoService.getFotosByProducto(prod.id);
                            return {
                                ...prod,
                                fotoPrincipal: fotos.length > 0
                                    ? { ...fotos[0], id: String(fotos[0].id) }
                                    : prod.fotoPrincipal
                            };
                        } catch (err) {
                            console.warn(`Error al cargar fotos del producto #${prod.id}`, err);
                        }
                        return prod;
                    })
                );
                setProductos(productosConFoto);

                // ✅ 4. Cargar reseñas reales
                const resResenas = await fetch(`http://localhost:8080/api/resenas/emprendedor/${idEmprendedor}`);
                if (resResenas.ok) {
                    setResenas(await resResenas.json());
                }

                // ✅ 5. Cargar estadísticas
                const resStats = await fetch(`http://localhost:8080/api/resenas/emprendedor/${idEmprendedor}/estadisticas`);
                if (resStats.ok) {
                    setEstadisticas(await resStats.json());
                }

            } catch (err) {
                console.error(err);
                setError("No se pudo cargar el perfil del emprendedor o sus productos");
                mostrarToast("Error al conectar con el servidor", "danger");
            } finally {
                setCargando(false);
            }
        };

        cargarDatos();
    }, [id]);

    const obtenerLinkWhatsApp = (nombreProducto?: string) => {
        if (!emprendedor?.telefono) return "#";
        const telefonoLimpio = emprendedor.telefono.replace(/\D/g, "");
        const textoMensaje = nombreProducto
            ? `Hola ${emprendedor.nombreEmprendimiento}, vi tu producto "${nombreProducto}" en la plataforma y me gustaría recibir más información.`
            : `Hola ${emprendedor.nombreEmprendimiento}, vi tu emprendimiento en la plataforma y quisiera ponerme en contacto.`;
        return `https://wa.me/${telefonoLimpio}?text=${encodeURIComponent(textoMensaje)}`;
    };

    const handleVerGaleria = async (prod: Producto) => {
        setProductoSeleccionado(prod);
        setCargandoGaleria(true);
        try {
            if (prod.id) {
                const fotos = await productoService.getFotosByProducto(prod.id);
                setFotosGaleria(fotos);
            }
        } catch (err) {
            console.error("Error al obtener fotos de la galería:", err);
            mostrarToast("No se pudieron cargar las imágenes adicionales", "warning");
        } finally {
            setCargandoGaleria(false);
        }
    };

    const formatearImagenSrc = (foto?: { imagenBase64?: string; rutaFoto?: string }) => {
        if (!foto) return "https://via.placeholder.com/200";
        if (foto.imagenBase64) {
            return foto.imagenBase64.startsWith("data:")
                ? foto.imagenBase64
                : `data:image/jpeg;base64,${foto.imagenBase64}`;
        }
        if (foto.rutaFoto) {
            return foto.rutaFoto.startsWith("http")
                ? foto.rutaFoto
                : `http://localhost:8080/${foto.rutaFoto}`;
        }
        return "https://via.placeholder.com/200";
    };

    // ✅ Formulario de reseña REAL conectado al backend
    const handleEnviarReseña = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!nuevoComentario.trim() || !nuevoNombre.trim()) {
            mostrarToast("Por favor completá tu nombre y comentario", "warning");
            return;
        }

        if (productos.length === 0) {
            mostrarToast("Este emprendimiento aún no tiene productos para calificar", "warning");
            return;
        }

        setEnviandoResena(true);
        try {
            const productoId = productos[0].id; // Califica al primer producto (representa al emprendimiento)

            const response = await fetch('http://localhost:8080/api/resenas', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    productoId: productoId,
                    nombreCliente: nuevoNombre,
                    emailCliente: nuevoEmail,
                    puntuacion: nuevaCalificacion,
                    comentario: nuevoComentario
                })
            });

            if (response.ok) {
                mostrarToast("¡Gracias! Tu reseña fue publicada con éxito", "success");
                setNuevoComentario("");
                setNuevoNombre("");
                setNuevoEmail("");
                setNuevaCalificacion(5);

                // Recargar reseñas y estadísticas
                if (emprendedor?.id) {
                    const resResenas = await fetch(`http://localhost:8080/api/resenas/emprendedor/${emprendedor.id}`);
                    if (resResenas.ok) setResenas(await resResenas.json());

                    const resStats = await fetch(`http://localhost:8080/api/resenas/emprendedor/${emprendedor.id}/estadisticas`);
                    if (resStats.ok) setEstadisticas(await resStats.json());
                }
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || "Error al publicar la reseña");
            }
        } catch (err: any) {
            console.error("Error al enviar reseña:", err);
            mostrarToast(err.message || "Error al conectar con el servidor", "danger");
        } finally {
            setEnviandoResena(false);
        }
    };

    const obtenerClaseToastBg = (tipo: 'success' | 'warning' | 'danger') => {
        switch (tipo) {
            case 'success': return 'bg-success text-white';
            case 'warning': return 'bg-warning text-dark';
            case 'danger': return 'bg-danger text-white';
            default: return 'bg-success text-white';
        }
    };

    const renderIconoToast = (tipo: 'success' | 'warning' | 'danger') => {
        switch (tipo) {
            case 'success': return <CheckCircle2 size={18} />;
            case 'warning': return <AlertTriangle size={18} />;
            case 'danger': return <XCircle size={18} />;
            default: return <CheckCircle2 size={18} />;
        }
    };

    if (cargando) {
        return <div className="text-center py-5">Cargando perfil y catálogo de productos...</div>;
    }

    if (error) {
        return <div className="alert alert-danger m-4">{error}</div>;
    }

    if (!emprendedor) {
        return <div className="text-center py-5">No se encontró el emprendedor.</div>;
    }

    return (
        <div className="min-h-screen bg-gray-50 py-5 position-relative">
            {/* TOAST */}
            <div className="position-fixed bottom-0 end-0 p-3" style={{ zIndex: 1080 }}>
                <div 
                    className={`toast align-items-center border-0 shadow-lg rounded-3 ${obtenerClaseToastBg(toastInfo.tipo)} ${toastInfo.visible ? 'show' : 'hide'}`} 
                    role="alert" 
                    aria-live="assertive" 
                    aria-atomic="true"
                >
                    <div className="d-flex">
                        <div className="toast-body d-flex align-items-center gap-2">
                            {renderIconoToast(toastInfo.tipo)}
                            <span className="fw-semibold">{toastInfo.mensaje}</span>
                        </div>
                        <button 
                            type="button" 
                            className={`btn-close me-2 m-auto ${toastInfo.tipo === 'warning' ? '' : 'btn-close-white'}`} 
                            onClick={() => setToastInfo(prev => ({ ...prev, visible: false }))}
                            aria-label="Close"
                        ></button>
                    </div>
                </div>
            </div>

            <div className="container">
                {/* 1. CABECERA DEL EMPRENDIMIENTO */}
                <div className="bg-white rounded shadow-sm p-4 mb-4">
                    <div className="d-flex justify-content-between align-items-start">
                        <div>
                            <h1 className="h2 font-bold text-gray-800 mb-1">{emprendedor.nombreEmprendimiento}</h1>
                            <p className="text-muted mb-2">
                                <strong>Emprendedor/a:</strong> {emprendedor.nombreCompleto}
                            </p>
                            <p className="mb-3">{emprendedor.descripcion}</p>
                            <p className="mb-2 text-secondary">
                                <strong>📞 Teléfono de Contacto:</strong> {emprendedor.telefono}
                            </p>

                            {/* INSIGNIA DE CALIFICACIÓN DINÁMICA */}
                            <div className="d-flex align-items-center gap-2 mb-3">
                                <span className="badge bg-warning text-dark fs-6 px-3 py-2">
                                    ★ {estadisticas.promedio.toFixed(1)} / 5.0
                                </span>
                                <span className="text-muted small">
                                    ({estadisticas.totalResenas} valoraciones)
                                </span>
                            </div>

                            {/* REDES SOCIALES */}
                            <div className="d-flex align-items-center gap-3 mb-4 flex-wrap">
                                <span className="text-muted small fw-semibold">Redes oficiales:</span>
                                
                                {(emprendedor as any).instagram && (
                                    <a 
                                        href={`https://instagram.com/${(emprendedor as any).instagram.replace('@', '')}`} 
                                        target="_blank" 
                                        rel="noopener noreferrer" 
                                        className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1"
                                    >
                                        <Camera size={16} /> Instagram
                                    </a>
                                )}

    {(emprendedor as any).instagram && (
        <a
            href={`https://instagram.com/${(emprendedor as any).instagram.replace('@', '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1"
        >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M8 0C5.829 0 5.556.01 4.703.048 3.85.088 3.269.222 2.76.42a3.9 3.9 0 0 0-1.417.923A3.9 3.9 0 0 0 .42 2.76C.222 3.268.087 3.85.048 4.7.01 5.555 0 5.827 0 8.001c0 2.172.01 2.444.048 3.297.04.852.174 1.433.372 1.942.205.526.478.972.923 1.417.444.445.89.719 1.416.923.51.198 1.09.333 1.942.372C5.555 15.99 5.827 16 8 16s2.444-.01 3.298-.048c.851-.04 1.434-.174 1.943-.372a3.9 3.9 0 0 0 1.416-.923c.445-.445.718-.891.923-1.417.197-.509.332-1.09.372-1.942C15.99 10.445 16 10.173 16 8s-.01-2.445-.048-3.299c-.04-.851-.175-1.433-.372-1.941a3.9 3.9 0 0 0-.923-1.417A3.9 3.9 0 0 0 13.24.42c-.51-.198-1.092-.333-1.943-.372C10.443.01 10.172 0 7.998 0zm-.717 1.442h.718c2.136 0 2.389.007 3.232.046.78.035 1.204.166 1.486.275.373.145.64.319.92.599.28.28.453.546.598.92.11.281.24.705.275 1.485.039.843.047 1.096.047 3.231s-.008 2.389-.047 3.232c-.035.78-.166 1.203-.275 1.485a2.5 2.5 0 0 1-.599.919c-.28.28-.546.453-.92.598-.28.11-.704.24-1.485.276-.843.038-1.096.047-3.232.047s-2.39-.009-3.233-.047c-.78-.036-1.203-.166-1.485-.276a2.47 2.47 0 0 1-.92-.598 2.48 2.48 0 0 1-.6-.92c-.109-.281-.24-.705-.275-1.485-.038-.843-.046-1.096-.046-3.233s.008-2.388.046-3.231c.036-.78.166-1.204.276-1.486.145-.373.319-.64.599-.92.28-.28.546-.453.92-.598.282-.11.705-.24 1.485-.276.738-.034 1.024-.044 2.515-.045zm4.988 1.328a.96.96 0 1 0 0 1.92.96.96 0 0 0 0-1.92m-4.27 1.222a3.008 3.008 0 1 0 0 6.016 3.008 3.008 0 0 0 0-6.016m0 1.442a1.566 1.566 0 1 1 0 3.132 1.566 1.566 0 0 1 0-3.132" />
            </svg> Instagram
        </a>
    )}

    {(emprendedor as any).facebook && (
        <a
            href={(emprendedor as any).facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1"
        >
            <Globe size={16} /> Facebook
        </a>
    )}

    {(emprendedor as any).web && (
        <a
            href={(emprendedor as any).web}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
        >
            <Globe size={16} /> Sitio Web
        </a>
    )}
</div>
                            
                            <a
                                href={obtenerLinkWhatsApp()}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-success fw-bold d-inline-flex align-items-center gap-2"
                            >
                                <MessageCircle size={18} /> Contactar por WhatsApp
                            </a>
                        </div>
                        <button className="btn btn-outline-secondary" type="button" onClick={() => navigate("/")}>
                            ← Volver
                        </button>
                    </div>
                </div>

                {/* 2. CATÁLOGO DE PRODUCTOS */}
                <h2 className="h4 font-bold text-gray-800 mb-3">Catálogo de Productos</h2>

                {productos.length > 0 ? (
                    <div className="row g-4">
                        {productos.map((prod) => (
                            <div key={prod.id} className="col-12 col-sm-6 col-md-4 col-lg-3">
                                <div className="card h-100 shadow-sm border-0">
                                    <img
                                        src={formatearImagenSrc(prod.fotoPrincipal)}
                                        alt={prod.nombre}
                                        className="card-img-top"
                                        style={{ height: "200px", objectFit: "cover" }}
                                    />
                                    <div className="card-body d-flex flex-column">
                                        <h5 className="card-title font-bold text-dark">{prod.nombre}</h5>
                                        <p className="card-text text-muted small flex-grow-1">{prod.descripcion}</p>
                                        
                                        <div className="d-flex flex-column gap-2 mt-3">
                                            <button
                                                className="btn btn-sm btn-outline-primary w-100"
                                                onClick={() => handleVerGaleria(prod)}
                                            >
                                                📷 Ver Imágenes
                                            </button>

                                            <a
                                                href={obtenerLinkWhatsApp(prod.nombre)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="btn btn-sm btn-success w-100 fw-bold d-flex align-items-center justify-content-center gap-1"
                                            >
                                                💬 Consultar por WhatsApp
                                            </a>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-white rounded p-4 text-center text-muted">
                        Este emprendimiento aún no tiene productos exhibidos.
                    </div>
                )}

                <hr className="my-5" />

                {/* 3. SECCIÓN DE RESEÑAS Y VALORACIONES (CONECTADA AL BACKEND) */}
                <section className="mb-5">
                    <h2 className="h4 font-bold text-gray-800 mb-3">Reputación y Opiniones</h2>

                    {/* A) Tarjeta resumen de métricas REALES */}
                    <div className="bg-white rounded shadow-sm p-4 mb-4">
                        <div className="row align-items-center text-center text-md-start">
                            <div className="col-md-4 border-end-md pb-3 pb-md-0 text-center">
                                <span className="text-muted small">Promedio General</span>
                                <h3 className="display-4 fw-bold text-warning mb-0">
                                    {estadisticas.promedio.toFixed(1)}
                                </h3>
                                <p className="text-warning mb-1">
                                    {"★".repeat(Math.round(estadisticas.promedio))}
                                    {"☆".repeat(5 - Math.round(estadisticas.promedio))}
                                </p>
                                <span className="text-muted small">
                                    (Basado en {estadisticas.totalResenas} comentarios)
                                </span>
                            </div>
                            <div className="col-md-8 ps-md-4 mt-3 mt-md-0">
                                <div className="d-flex justify-content-between mb-2 border-bottom pb-1">
                                    <span className="text-muted">Calidad del producto:</span>
                                    <strong className="text-success">{estadisticas.promedio.toFixed(1)} / 5</strong>
                                </div>
                                <div className="d-flex justify-content-between mb-2 border-bottom pb-1">
                                    <span className="text-muted">Puntualidad en la entrega:</span>
                                    <strong className="text-primary">{estadisticas.promedio.toFixed(1)} / 5</strong>
                                </div>
                                <div className="d-flex justify-content-between">
                                    <span className="text-muted">Atención al cliente:</span>
                                    <strong className="text-info">{estadisticas.promedio.toFixed(1)} / 5</strong>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* B) Formulario para dejar una nueva reseña (REAL) */}
                    <div className="bg-white rounded shadow-sm p-4 mb-4 border">
                        <h3 className="h5 font-bold text-dark mb-3">¿Compraste en este emprendimiento? Deja tu opinión</h3>
                        <form onSubmit={handleEnviarReseña}>
                            <div className="mb-3">
                                <label className="form-label text-muted small">Tu nombre: *</label>
                                <input 
                                    type="text" 
                                    className="form-control" 
                                    value={nuevoNombre}
                                    onChange={(e) => setNuevoNombre(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="mb-3">
                                <label className="form-label text-muted small">Tu email (opcional):</label>
                                <input 
                                    type="email" 
                                    className="form-control" 
                                    value={nuevoEmail}
                                    onChange={(e) => setNuevoEmail(e.target.value)}
                                />
                            </div>
                            <div className="mb-3">
                                <label className="form-label text-muted small d-block">Selecciona tu calificación:</label>
                                <select 
                                    className="form-select w-auto d-inline-block"
                                    value={nuevaCalificacion}
                                    onChange={(e) => setNuevaCalificacion(Number(e.target.value))}
                                >
                                    <option value={5}>★★★★★ (5/5) - Excelente</option>
                                    <option value={4}>★★★★☆ (4/5) - Muy Bueno</option>
                                    <option value={3}>★★★☆☆ (3/5) - Bueno</option>
                                    <option value={2}>★★☆☆☆ (2/5) - Regular</option>
                                    <option value={1}>★☆☆☆☆ (1/5) - Malo</option>
                                </select>
                            </div>
                            <div className="mb-3">
                                <textarea
                                    className="form-control"
                                    rows={3}
                                    placeholder="Cuéntanos tu experiencia con la entrega, la calidad y la atención..."
                                    value={nuevoComentario}
                                    onChange={(e) => setNuevoComentario(e.target.value)}
                                    required
                                />
                            </div>
                            <button 
                                type="submit" 
                                className="btn btn-primary fw-bold d-inline-flex align-items-center gap-2"
                                disabled={enviandoResena}
                            >
                                {enviandoResena ? (
                                    <>
                                        <Loader2 size={16} className="spinner-border spinner-border-sm" />
                                        Publicando...
                                    </>
                                ) : (
                                    "Publicar Reseña"
                                )}
                            </button>
                        </form>
                    </div>

                    {/* C) Listado de Comentarios REALES con Respuestas */}
                    <div className="d-flex flex-column gap-3">
                        {resenas.length === 0 ? (
                            <div className="bg-white rounded shadow-sm p-4 text-center text-muted">
                                Aún no hay reseñas para este emprendimiento. ¡Sé el primero en dejar una!
                            </div>
                        ) : (
                            resenas.map((resena) => (
                                <div key={resena.id} className="bg-white rounded shadow-sm p-4 border">
                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                        <strong className="text-dark">{resena.nombreCliente}</strong>
                                        <span className="text-muted small">
                                            {new Date(resena.fecha).toLocaleDateString('es-AR', {
                                                year: 'numeric',
                                                month: 'long',
                                                day: 'numeric'
                                            })}
                                        </span>
                                    </div>
                                    <div className="text-warning small mb-2">
                                        {"★".repeat(resena.puntuacion)}
                                        {"☆".repeat(5 - resena.puntuacion)}
                                    </div>
                                    <p className="text-secondary mb-2">"{resena.comentario}"</p>

                                    {resena.respuestaEmprendedor && (
                                        <div className="bg-light p-3 rounded border-start border-4 border-primary ms-3 mt-2">
                                            <strong className="text-primary small d-block mb-1">
                                                Respuesta de {emprendedor.nombreEmprendimiento}:
                                            </strong>
                                            <p className="text-dark small mb-0">{resena.respuestaEmprendedor}</p>
                                            {resena.fechaRespuesta && (
                                                <small className="text-muted">
                                                    Respondido el {new Date(resena.fechaRespuesta).toLocaleDateString('es-AR')}
                                                </small>
                                            )}
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </section>

                {/* MODAL DE GALERÍA DE FOTOS */}
                {productoSeleccionado && (
                    <div className="modal show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
                        <div className="modal-dialog modal-lg">
                            <div className="modal-content">
                                <div className="modal-header">
                                    <h5 className="modal-title">Galería: {productoSeleccionado.nombre}</h5>
                                    <button type="button" className="btn-close" onClick={() => setProductoSeleccionado(null)}></button>
                                </div>
                                <div className="modal-body">
                                    {cargandoGaleria ? (
                                        <div className="text-center py-4">Cargando fotos...</div>
                                    ) : fotosGaleria.length > 0 ? (
                                        <div className="row g-3">
                                            {fotosGaleria.map((foto) => (
                                                <div className="col-6 col-md-4" key={foto.id}>
                                                    <div className="card h-100 border-0 shadow-sm">
                                                        <img
                                                            src={formatearImagenSrc(foto)}
                                                            alt="Foto del producto"
                                                            className="rounded img-fluid"
                                                            style={{ height: "180px", objectFit: "cover", width: "100%" }}
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-center text-muted py-3">No hay más fotos en la galería para este producto.</p>
                                    )}
                                </div>
                                <div className="modal-footer d-flex justify-content-between">
                                    <a
                                        href={obtenerLinkWhatsApp(productoSeleccionado.nombre)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn btn-success fw-bold d-inline-flex align-items-center gap-2"
                                    >
                                        💬 Consultar sobre este producto
                                    </a>
                                    <button type="button" className="btn btn-secondary" onClick={() => setProductoSeleccionado(null)}>
                                        Cerrar
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default DetalleEmprendedor;