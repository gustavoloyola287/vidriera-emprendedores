import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Home, Box, User, LogOut, MessagesSquare, Star, Store, Bell, CheckCircle, Menu, X } from 'lucide-react';

import { InicioDash } from './iniciodash';
import MisProductos from './misproductos';
import { MiPerfil } from './miperfil';
import ChatInterno from '../components/ChatInterno';
import OpinionesYCalificaciones from './opinionesycalificaciones';

export const EmprendedorDashboard: React.FC = () => {
    const navigate = useNavigate();
    const { logout } = useAuth();

    const [activeTab, setActiveTab] = useState<'inicio' | 'productos' | 'perfil' | 'mensajes' | 'opinionesycalificaciones'>('inicio');
    const [mostrarNotificaciones, setMostrarNotificaciones] = useState<boolean>(false);
    const [menuAbierto, setMenuAbierto] = useState<boolean>(false); // ✅ hamburguesa

    const [notificaciones, setNotificaciones] = useState<{ id: number; texto: string; leida: boolean; tipo: string }[]>([]);

    const nombreEmprendedor = localStorage.getItem('nombreEmprendedor') || 'Emprendedor';
    const [fotoPerfil, setFotoPerfil] = useState<string | null>(localStorage.getItem('fotoPerfil'));
    const inicial = nombreEmprendedor.charAt(0).toUpperCase();

    // ✅ Cargar la foto real del emprendedor desde MongoDB al montar
    useEffect(() => {
        const cargarFoto = async () => {
            try {
                const response = await fetch('http://localhost:8080/api/emprendedor/perfil/foto', {
                    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
                });
                if (response.ok) {
                    const data = await response.json();
                    if (data.url) {
                        setFotoPerfil(data.url);
                        localStorage.setItem('fotoPerfil', data.url);
                    }
                }
            } catch (err) {
                console.error('Error al cargar foto de perfil:', err);
            }
        };
        cargarFoto();
    }, []);

    const handleCerrarSesion = () => {
        logout();
        navigate('/login');
    };

    // ✅ Al elegir una pestaña, cerrar el menú en móvil
    const seleccionarTab = (tab: typeof activeTab) => {
        setActiveTab(tab);
        setMenuAbierto(false);
    };

    const marcarComoLeidas = () => {
        setNotificaciones(prev => prev.map(n => ({ ...n, leida: true })));
    };

    const notificacionesNoLeidas = notificaciones.filter(n => !n.leida).length;

    // Botón de navegación (helper para no repetir el JSX)
    const NavBtn = ({ tab, icon: Icon, label }: { tab: typeof activeTab; icon: any; label: string }) => (
        <button
            type="button"
            className={`btn w-100 d-flex align-items-center gap-2 py-2 px-3 border-0 fw-medium text-start ${
                activeTab === tab ? 'btn-primary text-white shadow-sm' : 'btn-light bg-transparent text-dark'
            }`}
            style={{ borderRadius: '8px' }}
            onClick={() => seleccionarTab(tab)}
        >
            <Icon size={18} />
            <span>{label}</span>
        </button>
    );

    return (
        <div className="dashboard-app d-flex min-vh-100 bg-light position-relative">

            {/* Backdrop oscuro en móvil cuando el menú está abierto */}
            {menuAbierto && (
                <div
                    className="d-md-none position-fixed top-0 start-0 w-100 h-100"
                    style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1039 }}
                    onClick={() => setMenuAbierto(false)}
                />
            )}

            {/* SIDEBAR: estática en desktop, overlay deslizante en móvil */}
            <aside
                className="bg-white border-end d-flex flex-column justify-content-between p-3 shadow-sm"
                style={{
                    width: '250px',
                    minHeight: '100vh',
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    zIndex: 1040,
                    transform: menuAbierto ? 'translateX(0)' : 'translateX(-100%)',
                    transition: 'transform 0.25s ease',
                }}
            >
                <div className="d-flex flex-column gap-2">
                    <div className="px-3 py-2 mb-2 d-flex justify-content-between align-items-center">
                        <h6 className="fw-bold text-primary mb-0 d-flex align-items-center gap-2">
                            <Store size={20} /> Panel Municipal
                        </h6>
                        <button
                            type="button"
                            className="btn btn-sm btn-light d-md-none"
                            onClick={() => setMenuAbierto(false)}
                            aria-label="Cerrar menú"
                        >
                            <X size={16} />
                        </button>
                    </div>

                    <NavBtn tab="inicio" icon={Home} label="Inicio" />
                    <NavBtn tab="productos" icon={Box} label="Mis Productos" />
                    <NavBtn tab="mensajes" icon={MessagesSquare} label="Chat" />
                    <NavBtn tab="opinionesycalificaciones" icon={Star} label="Opiniones" />
                    <NavBtn tab="perfil" icon={User} label="Mi Perfil" />
                </div>

                <div className="pt-3 border-top">
                    <button
                        type="button"
                        className="btn btn-link w-100 d-flex align-items-center gap-2 py-2 px-3 text-danger text-decoration-none fw-medium text-start"
                        onClick={handleCerrarSesion}
                    >
                        <LogOut size={18} />
                        <span>Cerrar sesión</span>
                    </button>
                </div>
            </aside>

            {/* CONTENEDOR PRINCAL: en móvil ocupa todo el ancho (la sidebar es overlay) */}
            <div className="flex-grow-1 d-flex flex-column" style={{ width: '100%' }}>
                <header className="bg-white border-bottom px-2 px-md-4 py-3 shadow-sm d-flex justify-content-between align-items-center">
                    <div className="d-flex align-items-center gap-2">
                        {/* ✅ Botón hamburguesa solo en móvil */}
                        <button
                            type="button"
                            className="btn btn-light d-md-none"
                            onClick={() => setMenuAbierto(true)}
                            aria-label="Abrir menú"
                        >
                            <Menu size={20} />
                        </button>
                        <h4 className="fw-bold m-0 text-dark d-none d-sm-inline">Mi Emprendimiento</h4>
                        <h5 className="fw-bold m-0 text-dark d-sm-none">Mi Emprendimiento</h5>
                    </div>

                    <div className="d-flex align-items-center gap-2 gap-md-3">
                        <div className="position-relative">
                            <button
                                type="button"
                                className="btn btn-light position-relative rounded-circle p-2 d-flex align-items-center justify-content-center border"
                                style={{ width: '40px', height: '40px' }}
                                onClick={() => {
                                    setMostrarNotificaciones(!mostrarNotificaciones);
                                    if (!mostrarNotificaciones) marcarComoLeidas();
                                }}
                            >
                                <Bell size={18} className="text-secondary" />
                                {notificacionesNoLeidas > 0 && (
                                    <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style={{ fontSize: '10px' }}>
                                        {notificacionesNoLeidas}
                                    </span>
                                )}
                            </button>

                            {mostrarNotificaciones && (
                                <div
                                    className="position-absolute end-0 mt-2 bg-white border shadow-lg rounded-3 p-3"
                                    style={{ width: 'min(320px, 90vw)', zIndex: 1050 }}
                                >
                                    <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                                        <h6 className="fw-bold mb-0 text-dark">Notificaciones</h6>
                                        <span className="badge bg-light text-primary border">Municipalidad</span>
                                    </div>
                                    <div className="d-flex flex-column gap-2">
                                        {notificaciones.length === 0 ? (
                                            <p className="text-muted small text-center mb-0 py-2">No hay notificaciones nuevas.</p>
                                        ) : (
                                            notificaciones.map((notif) => (
                                                <div key={notif.id} className="p-2 bg-light rounded-3 d-flex align-items-start gap-2">
                                                    {notif.tipo === 'success' ? (
                                                        <CheckCircle size={16} className="text-success mt-1 flex-shrink-0" />
                                                    ) : (
                                                        <Star size={16} className="text-warning mt-1 flex-shrink-0" />
                                                    )}
                                                    <p className="text-secondary small mb-0">{notif.texto}</p>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Perfil con foto real o inicial */}
                        <div className="d-flex align-items-center gap-2 border-start ps-2 ps-md-3">
                            {fotoPerfil ? (
                                <img
                                    src={fotoPerfil}
                                    alt={nombreEmprendedor}
                                    className="rounded-circle object-fit-cover shadow-sm border"
                                    style={{ width: '36px', height: '36px' }}
                                />
                            ) : (
                                <div
                                    className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold shadow-sm"
                                    style={{ width: '36px', height: '36px', fontSize: '14px' }}
                                >
                                    {inicial}
                                </div>
                            )}
                            <span className="fw-semibold text-secondary small d-none d-md-inline">{nombreEmprendedor}</span>
                        </div>
                    </div>
                </header>

                <main className="flex-grow-1 p-2 p-md-4 overflow-auto">
                    {activeTab === 'inicio' && <InicioDash />}
                    {activeTab === 'opinionesycalificaciones' && <OpinionesYCalificaciones />}
                    {activeTab === 'productos' && <MisProductos />}
                    {activeTab === 'perfil' && <MiPerfil />}
                    {activeTab === 'mensajes' && <ChatInterno esAdmin={false} />}
                </main>
            </div>
        </div>
    );
};

export default EmprendedorDashboard;