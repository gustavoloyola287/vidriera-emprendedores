import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { emprendedorService } from '../services/emprendedorService';
import type { Emprendedor } from '../types/Emprendedor';
import CardEmprendedor from '../components/CardEmprendedor';

export const EmprendedoresPage = () => {
    const [emprendedores, setEmprendedores] = useState<Emprendedor[]>([]);
    const [loading, setLoading] = useState(true);
    const [vista, setVista] = useState<'mosaico' | 'lista'>('mosaico');
    const navigate = useNavigate();

    useEffect(() => {
        emprendedorService.getAll()
            .then(data => {
                // ✅ FILTRAR: Mostrar solo los que tienen rol de emprendedor
                const soloEmprendedores = data.filter(emp =>
                    emp.rol === 'ROLE_EMPRENDEDOR' || emp.rol === 'EMPRENDEDOR'
                );
                setEmprendedores(soloEmprendedores);
            })
            .catch(err => console.error('Error al obtener emprendedores:', err))
            .finally(() => setLoading(false));
    }, []);

    const handleVerPerfil = (id: number) => {
        navigate(`/emprendedores/${id}`);
    };

    if (loading) return <div className="p-8 text-center">Cargando emprendedores...</div>;

    return (
        <div className="max-w-7xl mx-auto px-4 py-8">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <h1 className="text-3xl font-bold text-gray-800 m-0">Emprendedores</h1>

                <div className="flex items-center gap-2 ml-auto">
                    <button
                        type="button"
                        onClick={() => setVista('mosaico')}
                        style={{
                            padding: '5px 12px',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            borderRadius: '6px',
                            border: '1px solid #0f294a',
                            backgroundColor: vista === 'mosaico' ? '#0f294a' : '#ffffff',
                            color: vista === 'mosaico' ? '#ffffff' : '#0f294a',
                            cursor: 'pointer',
                        }}
                    >
                        Mosaico
                    </button>

                    <button
                        type="button"
                        onClick={() => setVista('lista')}
                        style={{
                            padding: '5px 12px',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            borderRadius: '6px',
                            border: '1px solid #0f294a',
                            backgroundColor: vista === 'lista' ? '#0f294a' : '#ffffff',
                            color: vista === 'lista' ? '#ffffff' : '#0f294a',
                            cursor: 'pointer',
                        }}
                    >
                        Lista
                    </button>
                </div>
            </div>

            {vista === 'mosaico' ? (
                <div className="flex flex-wrap justify-center items-stretch gap-6 w-full">
                    {emprendedores.map((emp) => (
                        <div
                            key={emp.id}
                            className="flex items-stretch"
                            style={{ width: '220px', minHeight: '180px' }}
                        >
                            <CardEmprendedor
                                emprendedor={emp}
                                verPerfil={handleVerPerfil}
                                vista={vista}
                            />
                        </div>
                    ))}
                </div>
            ) : (
                <div className="flex flex-col gap-4 w-full">
                    {emprendedores.map((emp) => (
                        <div key={emp.id} className="w-full">
                            <CardEmprendedor
                                emprendedor={emp}
                                verPerfil={handleVerPerfil}
                                vista={vista}
                            />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
export default EmprendedoresPage;