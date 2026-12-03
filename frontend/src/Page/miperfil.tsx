import React, { useState, useEffect } from 'react';
import { Loader2, Send, CheckCircle2, AlertTriangle, XCircle, Camera } from 'lucide-react';

export interface EmprendedorPerfil {
    id: number;
    fotoperfil: File | null;
    nombreCompleto: string;
    descripcion: string;
    nombreEmprendimiento: string;
    email: string;
    telefono: string;
    instagram: string;
}

export const MiPerfil: React.FC = () => {
    const [formData, setFormData] = useState<EmprendedorPerfil>({
        id: 0,
        fotoperfil: null,
        nombreCompleto: '',
        descripcion: '',
        nombreEmprendimiento: '',
        email: '',
        telefono: '',
        instagram: ''
    });

    const [previewImagen, setPreviewImagen] = useState<string | null>(null);
    const [cargando, setCargando] = useState<boolean>(false);
    const [cargandoDatos, setCargandoDatos] = useState<boolean>(true);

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

    // ✅ Cargar datos reales al montar
    useEffect(() => {
        const cargarPerfil = async () => {
            try {
                const response = await fetch('http://localhost:8080/api/emprendedor/perfil', {
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                });
                if (response.ok) {
                    const data = await response.json();
                    setFormData(prev => ({
                        ...prev,
                        id: data.id,
                        nombreCompleto: data.nombreCompleto || '',
                        descripcion: data.descripcion || '',
                        nombreEmprendimiento: data.nombreEmprendimiento || '',
                        email: data.email || '',
                        telefono: data.telefono || '',
                        instagram: data.instagram || ''
                    }));
                } else {
                    mostrarToast('No se pudieron cargar los datos del perfil', 'danger');
                }
            } catch (error) {
                console.error('Error al cargar perfil:', error);
                mostrarToast('Error de conexión al cargar el perfil', 'danger');
            } finally {
                setCargandoDatos(false);
            }
        };

        cargarPerfil();
    }, []);

    // ✅ Cargar foto de perfil existente al montar
    useEffect(() => {
        const cargarFoto = async () => {
            try {
                const response = await fetch('http://localhost:8080/api/emprendedor/perfil/foto', {
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                });
                if (response.ok) {
                    const data = await response.json();
                    if (data.url) {
                        setPreviewImagen(data.url);
                    }
                }
            } catch (error) {
                console.error('Error al cargar foto:', error);
            }
        };

        cargarFoto();
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const subirFotoPerfil = async (archivo: File) => {
        const formData = new FormData();
        formData.append('foto', archivo);

        try {
            const response = await fetch('http://localhost:8080/api/emprendedor/perfil/foto', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: formData
            });

            if (response.ok) {
                const data = await response.json();
                setPreviewImagen(data.url);
                mostrarToast("Foto de perfil actualizada", "success");
            } else {
                const errorData = await response.json().catch(() => null);
                mostrarToast(errorData?.error || "Error al subir la foto", "danger");
            }
        } catch (error) {
            console.error('Error al subir foto:', error);
            mostrarToast("Error de conexión al subir la foto", "danger");
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const archivo = e.target.files[0];

            if (archivo.size > 2 * 1024 * 1024) {
                mostrarToast("La imagen no debe superar 2MB", "warning");
                return;
            }

            const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
            if (!validTypes.includes(archivo.type)) {
                mostrarToast("Formato no válido. Usá JPG, PNG o WEBP", "warning");
                return;
            }

            setPreviewImagen(URL.createObjectURL(archivo));
            subirFotoPerfil(archivo);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.nombreEmprendimiento.trim() || !formData.nombreCompleto.trim()) {
            mostrarToast("Los campos de nombres son obligatorios.", "warning");
            return;
        }

        if (formData.descripcion.trim().length < 10) {
            mostrarToast("La descripción del emprendimiento debe tener al menos 10 caracteres.", "warning");
            return;
        }

        setCargando(true);

        try {
            const response = await fetch('http://localhost:8080/api/emprendedor/perfil', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    nombreCompleto: formData.nombreCompleto,
                    nombreEmprendimiento: formData.nombreEmprendimiento,
                    descripcion: formData.descripcion,
                    telefono: formData.telefono,
                    instagram: formData.instagram
                })
            });

            if (response.ok) {
                mostrarToast("¡Perfil actualizado correctamente!", "success");
            } else {
                const errorData = await response.json().catch(() => null);
                mostrarToast(errorData?.error || "No se pudo actualizar el perfil", "danger");
            }
        } catch (err: any) {
            console.error("Error al actualizar perfil:", err);
            mostrarToast("Error de conexión al actualizar el perfil", "danger");
        } finally {
            setCargando(false);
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

    if (cargandoDatos) {
        return (
            <div className="container py-4 text-center">
                <Loader2 size={32} className="spinner-border text-primary" />
                <p className="mt-3 text-muted">Cargando perfil...</p>
            </div>
        );
    }

    return (
        <div className="container py-4 position-relative">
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

            <h2 className="fw-bold mb-1 text-dark">Mi Perfil Público</h2>
            <p className="text-muted small mb-4">
                Modificá la información de tu emprendimiento. Los cambios se guardan inmediatamente.
            </p>

            <div className="card border-0 shadow-sm p-4 rounded-4">
                <form onSubmit={handleSubmit}>
                    {/* Foto de Perfil */}
                    <div className="mb-4 text-center text-md-start d-flex flex-column flex-md-row align-items-center gap-4">
                        <div className="position-relative">
                            <div 
                                className="rounded-circle bg-light border d-flex align-items-center justify-content-center overflow-hidden shadow-sm"
                                style={{ width: '90px', height: '90px' }}
                            >
                                {previewImagen ? (
                                    <img src={previewImagen} alt="Preview" className="w-100 h-100 object-fit-cover" />
                                ) : (
                                    <Camera size={32} className="text-muted" />
                                )}
                            </div>
                        </div>
                        <div>
                            <label className="form-label fw-semibold text-secondary small">
                                Logo o Imagen del Emprendimiento
                            </label>
                            <input
                                type="file"
                                className="form-control form-control-sm"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleFileChange}
                            />
                            <span className="text-muted style-micro d-block mt-1">
                                Formatos permitidos: JPG, PNG o WEBP (Máx. 2MB).
                            </span>
                        </div>
                    </div>

                    <div className="row g-3 mb-3">
                        <div className="col-md-6 text-start">
                            <label className="form-label fw-semibold text-secondary small">
                                Nombre del Emprendimiento <span className="text-danger">*</span>
                            </label>
                            <input
                                type="text"
                                className="form-control"
                                name="nombreEmprendimiento"
                                value={formData.nombreEmprendimiento}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="col-md-6 text-start">
                            <label className="form-label fw-semibold text-secondary small">
                                Nombre Completo del Titular <span className="text-danger">*</span>
                            </label>
                            <input
                                type="text"
                                className="form-control"
                                name="nombreCompleto"
                                value={formData.nombreCompleto}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    </div>

                    <div className="row g-3 mb-3">
                        <div className="col-md-6 text-start">
                            <label className="form-label fw-semibold text-secondary small">
                                Correo Electrónico
                            </label>
                            <input
                                type="email"
                                className="form-control bg-light"
                                name="email"
                                value={formData.email}
                                disabled
                            />
                        </div>

                        <div className="col-md-6 text-start">
                            <label className="form-label fw-semibold text-secondary small">
                                Teléfono de Contacto <span className="text-danger">*</span>
                            </label>
                            <input
                                type="tel"
                                className="form-control"
                                name="telefono"
                                value={formData.telefono}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    </div>

                    <div className="mb-3 text-start">
                        <div className="d-flex justify-content-between mb-1">
                            <label className="form-label fw-semibold text-secondary small mb-0">
                                Descripción del Emprendimiento <span className="text-danger">*</span>
                            </label>
                            <span className="text-muted style-micro">{formData.descripcion.length}/250</span>
                        </div>
                        <textarea
                            className="form-control"
                            rows={3}
                            maxLength={250}
                            name="descripcion"
                            value={formData.descripcion}
                            onChange={handleChange}
                            required
                        ></textarea>
                    </div>

                    {/* Instagram */}
                    <hr className="my-4" />
                    <h5 className="fw-bold text-dark mb-3 text-start fs-6">Redes Sociales</h5>
                    <p className="text-muted small mb-3 text-start">
                        Estos enlaces se mostrarán en tu perfil público.
                    </p>

                <div className="mb-4 text-start">
    <label className="form-label fw-semibold text-secondary small d-flex align-items-center gap-1">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16" className="text-danger" aria-hidden="true">
            <path d="M8 0C5.829 0 5.556.01 4.703.048 3.85.088 3.269.222 2.76.42a3.9 3.9 0 0 0-1.417.923A3.9 3.9 0 0 0 .42 2.76C.222 3.268.087 3.85.048 4.7.01 5.555 0 5.827 0 8.001c0 2.172.01 2.444.048 3.297.04.852.174 1.433.372 1.942.205.526.478.972.923 1.417.444.445.89.719 1.416.923.51.198 1.09.333 1.942.372C5.555 15.99 5.827 16 8 16s2.444-.01 3.298-.048c.851-.04 1.434-.174 1.943-.372a3.9 3.9 0 0 0 1.416-.923c.445-.445.718-.891.923-1.417.197-.509.332-1.09.372-1.942C15.99 10.445 16 10.173 16 8s-.01-2.445-.048-3.299c-.04-.851-.175-1.433-.372-1.941a3.9 3.9 0 0 0-.923-1.417A3.9 3.9 0 0 0 13.24.42c-.51-.198-1.092-.333-1.943-.372C10.443.01 10.172 0 7.998 0zm-.717 1.442h.718c2.136 0 2.389.007 3.232.046.78.035 1.204.166 1.486.275.373.145.64.319.92.599.28.28.453.546.598.92.11.281.24.705.275 1.485.039.843.047 1.096.047 3.231s-.008 2.389-.047 3.232c-.035.78-.166 1.203-.275 1.485a2.5 2.5 0 0 1-.599.919c-.28.28-.546.453-.92.598-.28.11-.704.24-1.485.276-.843.038-1.096.047-3.232.047s-2.39-.009-3.233-.047c-.78-.036-1.203-.166-1.485-.276a2.47 2.47 0 0 1-.92-.598 2.48 2.48 0 0 1-.6-.92c-.109-.281-.24-.705-.275-1.485-.038-.843-.046-1.096-.046-3.233s.008-2.388.046-3.231c.036-.78.166-1.204.276-1.486.145-.373.319-.64.599-.92.28-.28.546-.453.92-.598.282-.11.705-.24 1.485-.276.738-.034 1.024-.044 2.515-.045zm4.988 1.328a.96.96 0 1 0 0 1.92.96.96 0 0 0 0-1.92m-4.27 1.222a3.008 3.008 0 1 0 0 6.016 3.008 3.008 0 0 0 0-6.016m0 1.442a1.566 1.566 0 1 1 0 3.132 1.566 1.566 0 0 1 0-3.132" />
        </svg> Instagram
    </label>
    <input
        type="text"
        className="form-control"
        name="instagram"
        placeholder="@tuemprendimiento"
        value={formData.instagram}
        onChange={handleChange}
    />
</div>

                    <div className="d-flex justify-content-end">
                        <button
                            type="submit"
                            className="btn btn-primary px-4 py-2 d-flex align-items-center gap-2 fw-bold"
                            disabled={cargando}
                        >
                            {cargando ? (
                                <>
                                    <Loader2 size={16} className="spinner-border spinner-border-sm" />
                                    Guardando...
                                </>
                            ) : (
                                <>
                                    <Send size={16} /> Guardar Cambios
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default MiPerfil;