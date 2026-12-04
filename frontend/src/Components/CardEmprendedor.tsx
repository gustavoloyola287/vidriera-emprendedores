import { useState } from 'react';
import type { Emprendedor } from '../types/Emprendedor';
import { resolverEmprendedorId } from '../utils/idHelper';

interface CardEmprendedorProps {
    emprendedor: Emprendedor;
    verPerfil: (id: number) => void;
    vista?: 'mosaico' | 'lista';
}

function CardEmprendedor(props: CardEmprendedorProps) {
    const vistaActual = props.vista ?? 'mosaico';
    const esLista = vistaActual === 'lista';
    const [mostrarDesc, setMostrarDesc] = useState(false);

    const handleVerPerfilClick = () => {
        const idDestino = resolverEmprendedorId(props.emprendedor);
        if (!idDestino) return;
        props.verPerfil(idDestino);
    };

    const puedeExpandir = !esLista && Boolean(props.emprendedor.descripcion);
    const verTextoDescriptivo = esLista || mostrarDesc;

    return (
        <div
            style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                padding: '18px 20px',
                boxShadow: '0 2px 8px rgba(15, 41, 74, 0.06)',
                display: 'flex',
                flexDirection: esLista ? 'row' : 'column',
                alignItems: esLista ? 'center' : 'stretch',
                justifyContent: 'space-between',
                gap: esLista ? '20px' : '12px',
                width: '100%',
                height: esLista ? 'auto' : '100%',
            }}
        >
            <div style={{ flex: 1, minWidth: 0 }}>
                <h2
                    style={{
                        margin: 0,
                        fontSize: esLista ? '1.3rem' : '1.15rem',
                        fontWeight: 700,
                        color: '#0f294a',
                        lineHeight: 1.25,
                    }}
                >
                    {props.emprendedor.nombreEmprendimiento}
                </h2>

                <p
                    style={{
                        margin: '6px 0 0 0',
                        fontSize: '0.88rem',
                        fontWeight: 500,
                        color: '#475569',
                    }}
                >
                    {props.emprendedor.nombreCompleto}
                </p>

                {puedeExpandir && (
                    <button
                        type="button"
                        onClick={() => setMostrarDesc((prev: any) => !prev)}
                        style={{
                            marginTop: '8px',
                            padding: 0,
                            border: 'none',
                            background: 'transparent',
                            color: '#0d9488',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            textAlign: 'left',
                        }}
                    >
                        {mostrarDesc ? 'Ocultar descripción' : 'Ver más'}
                    </button>
                )}

                {verTextoDescriptivo && props.emprendedor.descripcion && (
                    <p
                        style={{
                            margin: '8px 0 0 0',
                            fontSize: '0.88rem',
                            color: '#64748b',
                            lineHeight: 1.4,
                        }}
                    >
                        {props.emprendedor.descripcion}
                    </p>
                )}
            </div>

            <button
                type="button"
                onClick={handleVerPerfilClick}
                style={{
                    backgroundColor: '#0f294a',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '8px 14px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    flexShrink: 0,
                    alignSelf: esLista ? 'center' : 'flex-start',
                }}
            >
                Ver Perfil
            </button>
        </div>
    );
}
export default CardEmprendedor;