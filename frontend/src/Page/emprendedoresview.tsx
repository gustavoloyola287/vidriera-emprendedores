import React, { useState, useEffect, useMemo } from 'react';
import { Search, Edit, Ban, Trash2, CheckCircle2, Plus, RefreshCw, AlertTriangle, XCircle } from 'lucide-react';
import ModalNuevoEmprendedor from '../components/modalemprendedor';

// ✅ CORREGIDO: Solo usamos el endpoint de administración (el público ahora devuelve productos)
const API_URL_ADMIN = 'http://localhost:8080/api/admin/emprendedores/todos';

export interface Usuario {
    id: number;
    nombre: string;
    nombreEmprendimiento?: string;
    email: string;
    telefono?: string;
    rol: 'ADMIN' | 'EMPRENDEDOR' | 'MODERADOR' | 'SUPER_ADMIN';
    estado: 'ACTIVO' | 'SUSPENDIDO' | 'RECHAZADO' | 'PENDIENTE';
}

interface Metricas {
    activos: number;
    suspendidos: number;
    admins: number;
    rechazados: number;
    total: number;
}

export const UsuariosView: React.FC = () => {
    const [usuarios, setUsuarios] = useState<Usuario[]>([]);
    const [cargando, setCargando] = useState<boolean>(true);
    const [errorApi, setErrorApi] = useState<string | null>(null);

    const [metricas, setMetricas] = useState<Metricas>({ activos: 0, suspendidos: 0, admins: 0, rechazados: 0, total: 0 });

    const [filtroEstadoCard, setFiltroEstadoCard] = useState<string>('TODOS');
    const [filtroRolSelect, setFiltroRolSelect] = useState<string>('TODOS');
    const [busquedaInput, setBusquedaInput] = useState<string>('');
    const [busquedaAplicada, setBusquedaAplicada] = useState<string>('');
    
    const [paginaActual, setPaginaActual] = useState<number>(1);
    const elementosPorPagina = 5;

    const [usuarioAEditar, setUsuarioAEditar] = useState<Usuario | null>(null);
    const [isCrearModalOpen, setIsCrearModalOpen] = useState<boolean>(false);
    const [guardandoEdicion, setGuardandoEdicion] = useState<boolean>(false);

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

    const getAuthHeaders = () => ({
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
    });

    const obtenerEmprendedores = async () => {
        setCargando(true);
        setErrorApi(null);
        try {
            // ✅ CORREGIDO: Llamamos al endpoint de administración que devuelve EmprendedorDTO
            const response = await fetch(API_URL_ADMIN, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
            
            const data = await response.json();
            
            const usuariosMapeados: Usuario[] = data.map((emp: any) => {
                let rolNormalizado: 'ADMIN' | 'EMPRENDEDOR' | 'MODERADOR' | 'SUPER_ADMIN' = 'EMPRENDEDOR';
                
                if (emp.rol === 'ROLE_ADMIN' || emp.rol === 'ADMIN') rolNormalizado = 'ADMIN';
                else if (emp.rol === 'ROLE_SUPER_ADMIN' || emp.rol === 'SUPER_ADMIN') rolNormalizado = 'SUPER_ADMIN';
                else if (emp.rol === 'ROLE_MODERADOR' || emp.rol === 'MODERADOR') rolNormalizado = 'MODERADOR';

                return {
                    id: emp.id,
                    nombre: emp.nombreCompleto || 'Sin nombre',
                    nombreEmprendimiento: emp.nombreEmprendimiento || '',
                    email: emp.email || 'Sin email',
                    telefono: emp.telefono || '',
                    rol: rolNormalizado,
                    estado: (emp.estado || 'ACTIVO').toUpperCase()
                };
            });

            setUsuarios(usuariosMapeados);
        } catch (err: any) {
            console.error("Error al conectar con el endpoint de administración:", err);
            setErrorApi("No se pudo conectar con el servidor backend.");
            mostrarToast("Error al conectar con el servidor", "danger");
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        obtenerEmprendedores();
    }, []);

    useEffect(() => {
        const soloEmprendedores = usuarios.filter(u => u.rol === 'EMPRENDEDOR');
        setMetricas({
            activos: soloEmprendedores.filter(u => u.estado === 'ACTIVO').length,
            suspendidos: soloEmprendedores.filter(u => u.estado === 'SUSPENDIDO').length,
            rechazados: soloEmprendedores.filter(u => u.estado === 'RECHAZADO').length,
            admins: 0,
            total: soloEmprendedores.length
        });
    }, [usuarios]);

    // ✅ Eliminar emprendedor
    const handleEliminar = async (id: number) => {
        if (!confirm('¿Estás seguro de eliminar este emprendedor permanentemente?')) return;
        try {
            const response = await fetch(`http://localhost:8080/api/admin/emprendedores/${id}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });
            if (response.ok) {
                setUsuarios(prev => prev.filter(u => u.id !== id));
                mostrarToast("Emprendedor eliminado correctamente", "success");
            } else {
                const data = await response.json().catch(() => null);
                mostrarToast(data?.message || "No se pudo eliminar el registro en el servidor.", "warning");
            }
        } catch (error) {
            console.error('Error al eliminar:', error);
            mostrarToast("Error de conexión al intentar eliminar.", "danger");
        }
    };

    // ✅ Suspender/Activar
    const handleToggleSuspender = async (usuario: Usuario) => {
        const nuevoEstado = usuario.estado === 'SUSPENDIDO' ? 'ACTIVO' : 'SUSPENDIDO';
        try {
            const response = await fetch(
                `http://localhost:8080/api/admin/emprendedores/${usuario.id}/estado?nuevoEstado=${nuevoEstado}`,
                {
                    method: 'PUT',
                    headers: getAuthHeaders()
                }
            );
            if (response.ok) {
                setUsuarios(prev => prev.map(u => 
                    u.id === usuario.id ? { ...u, estado: nuevoEstado as Usuario['estado'] } : u
                ));
                mostrarToast(
                    nuevoEstado === 'SUSPENDIDO' ? 'Emprendedor suspendido' : 'Emprendedor activado',
                    nuevoEstado === 'SUSPENDIDO' ? 'warning' : 'success'
                );
            } else {
                const data = await response.json().catch(() => null);
                mostrarToast(data?.message || "No se pudo actualizar el estado.", "danger");
            }
        } catch (error) {
            console.error('Error al cambiar estado:', error);
            mostrarToast("Error de conexión al cambiar el estado.", "danger");
        }
    };

    const handleAbrirEdicion = (usuario: Usuario) => {
        setUsuarioAEditar({ ...usuario });
    };

    // ✅ Editar emprendedor
    const handleGuardarEdicion = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!usuarioAEditar) return;
        setGuardandoEdicion(true);
        try {
            const response = await fetch(`http://localhost:8080/api/admin/emprendedores/${usuarioAEditar.id}`, {
                method: 'PUT',
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    nombreCompleto: usuarioAEditar.nombre,
                    email: usuarioAEditar.email,
                    telefono: usuarioAEditar.telefono || ''
                })
            });
            if (response.ok) {
                setUsuarios(prev => prev.map(u => 
                    u.id === usuarioAEditar.id ? usuarioAEditar : u
                ));
                setUsuarioAEditar(null);
                mostrarToast("Cambios guardados con éxito", "success");
            } else {
                const data = await response.json().catch(() => null);
                mostrarToast(data?.message || "No se pudo guardar la edición.", "danger");
            }
        } catch (error) {
            console.error('Error al editar:', error);
            mostrarToast("Error de conexión al guardar.", "danger");
        } finally {
            setGuardandoEdicion(false);
        }
    };

    const usuariosFiltrados = useMemo(() => {
        return usuarios.filter(u => {
            if (u.rol === 'ADMIN' || u.rol === 'SUPER_ADMIN' || u.rol === 'MODERADOR') {
                return false; 
            }

            const coincideBusqueda = 
                u.nombre.toLowerCase().includes(busquedaAplicada.toLowerCase()) ||
                u.email.toLowerCase().includes(busquedaAplicada.toLowerCase()) ||
                (u.nombreEmprendimiento && u.nombreEmprendimiento.toLowerCase().includes(busquedaAplicada.toLowerCase()));

            const coincideRol = filtroRolSelect === 'TODOS' || u.rol === filtroRolSelect;

            let coincideCard = true;
            if (filtroEstadoCard === 'ADMIN') {
                coincideCard = false; 
            } else if (filtroEstadoCard !== 'TODOS') {
                coincideCard = u.estado === filtroEstadoCard;
            }

            return coincideBusqueda && coincideRol && coincideCard;
        });
    }, [usuarios, busquedaAplicada, filtroRolSelect, filtroEstadoCard]);

    const totalPaginas = Math.ceil(usuariosFiltrados.length / elementosPorPagina) || 1;
    const usuariosPaginados = useMemo(() => {
        const inicio = (paginaActual - 1) * elementosPorPagina;
        return usuariosFiltrados.slice(inicio, inicio + elementosPorPagina);
    }, [usuariosFiltrados, paginaActual]);

    const handleCardClick = (filtro: string) => {
        setFiltroEstadoCard(prev => prev === filtro ? 'TODOS' : filtro);
        setPaginaActual(1);
    };

    const handleBuscar = () => {
        setBusquedaAplicada(busquedaInput);
        setPaginaActual(1);
    };

    const renderBadgeEstado = (estado: Usuario['estado']) => {
        switch (estado) {
            case 'ACTIVO': return <span className="badge bg-success-subtle text-success border border-success px-2 py-1">Activo</span>;
            case 'SUSPENDIDO': return <span className="badge bg-secondary-subtle text-secondary border border-secondary px-2 py-1">Suspendido</span>;
            case 'RECHAZADO': return <span className="badge bg-danger-subtle text-danger border border-danger px-2 py-1">Rechazado</span>;
            default: return <span className="badge bg-warning-subtle text-warning border border-warning px-2 py-1">Pendiente</span>;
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

    return (
        <div className="container-fluid p-0 position-relative">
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

            <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold m-0">Gestión de Emprendedores</h5>
                <div className="d-flex gap-2">
                    <button className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1" onClick={obtenerEmprendedores}>
                        <RefreshCw size={14} /> Recargar
                    </button>
                    <button className="btn btn-success d-flex align-items-center gap-1" onClick={() => setIsCrearModalOpen(true)}>
                        <Plus size={16} /> Nuevo Emprendedor
                    </button>
                </div>
            </div>

            {errorApi && (
                <div className="alert alert-danger py-2 small" role="alert">{errorApi}</div>
            )}

            <div className="row g-3 mb-4">
                <div className="col-md-4">
                    <div className={`card border-0 shadow-sm border-start border-success border-4 ${filtroEstadoCard === 'ACTIVO' ? 'bg-success-subtle' : ''}`} style={{ cursor: 'pointer' }} onClick={() => handleCardClick('ACTIVO')}>
                        <div className="card-body p-3">
                            <span className="text-muted small fw-semibold">Activos</span>
                            <h2 className="fw-bold my-1 text-success">{metricas.activos}</h2>
                        </div>
                    </div>
                </div>
                <div className="col-md-4">
                    <div className={`card border-0 shadow-sm border-start border-secondary border-4 ${filtroEstadoCard === 'SUSPENDIDO' ? 'bg-secondary-subtle' : ''}`} style={{ cursor: 'pointer' }} onClick={() => handleCardClick('SUSPENDIDO')}>
                        <div className="card-body p-3">
                            <span className="text-muted small fw-semibold">Suspendidos</span>
                            <h2 className="fw-bold my-1 text-secondary">{metricas.suspendidos}</h2>
                        </div>
                    </div>
                </div>
                <div className="col-md-4">
                    <div className={`card border-0 shadow-sm border-start border-danger border-4 ${filtroEstadoCard === 'RECHAZADO' ? 'bg-danger-subtle' : ''}`} style={{ cursor: 'pointer' }} onClick={() => handleCardClick('RECHAZADO')}>
                        <div className="card-body p-3">
                            <span className="text-muted small fw-semibold">Rechazados</span>
                            <h2 className="fw-bold my-1 text-danger">{metricas.rechazados}</h2>
                        </div>
                    </div>
                </div>
            </div>

            <div className="card border-0 shadow-sm mb-4">
                <div className="card-body p-3">
                    <div className="row g-2">
                        <div className="col-md-7 position-relative">
                            <Search className="position-absolute top-50 start-0 translate-middle-y ms-3 text-muted" size={16} />
                            <input 
                                type="text" 
                                className="form-control ps-5" 
                                placeholder="Buscar por nombre, emprendimiento o email..." 
                                value={busquedaInput}
                                onChange={(e) => setBusquedaInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleBuscar()}
                            />
                        </div>
                        <div className="col-md-3">
                            <select className="form-select" value={filtroRolSelect} onChange={(e) => { setFiltroRolSelect(e.target.value); setPaginaActual(1); }}>
                                <option value="TODOS">Todos los roles</option>
                                <option value="EMPRENDEDOR">Emprendedor</option>
                            </select>
                        </div>
                        <div className="col-md-2">
                            <button className="btn btn-primary w-100" onClick={handleBuscar}>Buscar</button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="card border-0 shadow-sm">
                <div className="card-body p-0">
                    <div className="table-responsive">
                        <table className="table align-middle mb-0">
                            <thead className="table-light">
                                <tr>
                                    <th>Nombre / Emprendimiento</th>
                                    <th>Email</th>
                                    <th>Rol</th>
                                    <th>Estado</th>
                                    <th className="text-end">Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {cargando ? (
                                    <tr><td colSpan={5} className="text-center py-4 text-muted">Cargando emprendedores...</td></tr>
                                ) : usuariosPaginados.length > 0 ? (
                                    usuariosPaginados.map((usuario) => (
                                        <tr key={usuario.id}>
                                            <td className="fw-semibold">
                                                {usuario.nombre}
                                                {usuario.nombreEmprendimiento && (
                                                    <div className="text-muted small fw-normal mt-1">
                                                        🏪 {usuario.nombreEmprendimiento}
                                                    </div>
                                                )}
                                            </td>
                                            <td>{usuario.email}</td>
                                            <td className="text-capitalize">{usuario.rol.toLowerCase().replace('role_', '')}</td>
                                            <td>{renderBadgeEstado(usuario.estado)}</td>
                                            <td className="text-end">
                                                <div className="d-flex align-items-center justify-content-end gap-1 flex-nowrap">
                                                    <button className="btn btn-sm btn-outline-primary px-2" onClick={() => handleAbrirEdicion(usuario)}><Edit size={14} /> Editar</button>
                                                    <button 
                                                        className={`btn btn-sm ${usuario.estado === 'SUSPENDIDO' ? 'btn-outline-success' : 'btn-outline-warning'} px-2`} 
                                                        onClick={() => handleToggleSuspender(usuario)}
                                                    >
                                                        {usuario.estado === 'SUSPENDIDO' ? <><CheckCircle2 size={14} /> Activar</> : <><Ban size={14} /> Suspender</>}
                                                    </button>
                                                    <button className="btn btn-sm btn-outline-danger px-2" onClick={() => handleEliminar(usuario.id)}><Trash2 size={14} /> Eliminar</button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan={5} className="text-center py-4 text-muted">No se encontraron registros.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="card-footer bg-white d-flex justify-content-between align-items-center py-3">
                    <span className="small text-muted">
                        {usuariosFiltrados.length > 0 ? `Mostrando ${((paginaActual - 1) * elementosPorPagina) + 1} a ${Math.min(paginaActual * elementosPorPagina, usuariosFiltrados.length)} de ${usuariosFiltrados.length} usuarios` : 'Sin resultados'}
                    </span>
                    <ul className="pagination pagination-sm mb-0">
                        <li className={`page-item ${paginaActual === 1 ? 'disabled' : ''}`}>
                            <button className="page-link" onClick={() => setPaginaActual(prev => Math.max(prev - 1, 1))}>Anterior</button>
                        </li>
                        {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((num) => (
                            <li key={num} className={`page-item ${paginaActual === num ? 'active' : ''}`}>
                                <button className="page-link" onClick={() => setPaginaActual(num)}>{num}</button>
                            </li>
                        ))}
                        <li className={`page-item ${paginaActual >= totalPaginas ? 'disabled' : ''}`}>
                            <button className="page-link" onClick={() => setPaginaActual(prev => Math.min(prev + 1, totalPaginas))}>Siguiente</button>
                        </li>
                    </ul>
                </div>
            </div>

            {usuarioAEditar && (
                <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content border-0 shadow">
                            <div className="modal-header">
                                <h6 className="modal-title fw-bold">Editar Usuario #{usuarioAEditar.id}</h6>
                                <button type="button" className="btn-close" onClick={() => setUsuarioAEditar(null)}></button>
                            </div>
                            <form onSubmit={handleGuardarEdicion}>
                                <div className="modal-body">
                                    <div className="mb-3">
                                        <label className="form-label small fw-semibold">Nombre</label>
                                        <input type="text" className="form-control form-control-sm" value={usuarioAEditar.nombre} onChange={(e) => setUsuarioAEditar({ ...usuarioAEditar, nombre: e.target.value })} required />
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label small fw-semibold">Email</label>
                                        <input type="email" className="form-control form-control-sm" value={usuarioAEditar.email} onChange={(e) => setUsuarioAEditar({ ...usuarioAEditar, email: e.target.value })} required />
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label small fw-semibold">Teléfono</label>
                                        <input type="text" className="form-control form-control-sm" value={usuarioAEditar.telefono || ''} onChange={(e) => setUsuarioAEditar({ ...usuarioAEditar, telefono: e.target.value })} />
                                    </div>
                                </div>
                                <div className="modal-footer py-2">
                                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setUsuarioAEditar(null)} disabled={guardandoEdicion}>Cancelar</button>
                                    <button type="submit" className="btn btn-sm btn-primary" disabled={guardandoEdicion}>
                                        {guardandoEdicion ? 'Guardando...' : 'Guardar Cambios'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            <ModalNuevoEmprendedor
                isOpen={isCrearModalOpen}
                onClose={() => setIsCrearModalOpen(false)}
                onSuccess={() => { setIsCrearModalOpen(false); obtenerEmprendedores(); }}
            />
        </div>
    );
};

export default UsuariosView;