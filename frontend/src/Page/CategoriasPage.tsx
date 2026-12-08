import React, { useEffect, useState } from 'react';
import { productoService } from '../services/productoService';
import type { Producto, Categoria } from '../types/Producto';
import { ChevronDown, ChevronUp, Package, Utensils, Shirt, Palette, Sparkles, Cpu, Film, AlertTriangle } from 'lucide-react';

const ICONOS: Record<string, React.ElementType> = {
    gastronomia: Utensils,
    indumentaria: Shirt,
    arte: Palette,
    artesania: Palette,
    artesanias: Palette,
    tecnologia: Cpu,
    cultura: Film,
};

export const CategoriasPage = () => {
    const [categorias, setCategorias] = useState<Categoria[]>([]);
    const [loading, setLoading] = useState(true);
    const [categoriaAbierta, setCategoriaAbierta] = useState<number | string | null>(null);
    const [productosCategoria, setProductosCategoria] = useState<Producto[]>([]);
    const [loadingProductos, setLoadingProductos] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [vista, setVista] = useState<'mosaico' | 'lista'>('mosaico');

    useEffect(() => {
        productoService.getCategorias()
            .then((data) => {
                if (Array.isArray(data)) {
                    setCategorias(data);
                }
            })
            .catch((err) => {
                console.error('Error al obtener categorías:', err);
                setError('No se pudieron cargar las categorías desde el servidor.');
            })
            .finally(() => setLoading(false));
    }, []);
    // revisar y corrgir para que devuelva los productos de la categoria seleccionada, si ya se tiene el objeto categoria
    const toggleCategoria = async (cat: Categoria | any, catId: number | string) => {
        if (categoriaAbierta === catId) {
            setCategoriaAbierta(null);
            setProductosCategoria([]);
            return;
        }

        setCategoriaAbierta(catId);

        if (typeof cat === 'object' && Array.isArray(cat.productos)) {
            setProductosCategoria(cat.productos);
            return;
        }

        setLoadingProductos(true);
        try {
            const productos = await productoService.getProductosPorCategoria(catId);
            setProductosCategoria(productos);
        } catch (err) {
            console.error('Error al obtener productos de la categoría:', err);
            setProductosCategoria([]);
        } finally {
            setLoadingProductos(false);
        }
    };

    const obtenerIcono = (nombre: string) => {
        const key = nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const IconComponent = ICONOS[key] || Sparkles;
        return <IconComponent className="w-7 h-7 text-teal-600" />;
    };

    return (
        <div className="min-h-screen bg-gray-50 py-12">
            <div className="max-w-7xl mx-auto px-4">
                
                {/* Cabecera */}
                <div className="text-center mb-10">
                    <h1 className="text-4xl font-extrabold mb-2" style={{ color: '#002040' }}>
                        Categorías
                    </h1>
                    <p className="text-gray-500 max-w-md mx-auto">
                        Explorá los productos de nuestros emprendedores según tu categoría de interés
                    </p>
                </div>

                {/* Mensaje de Error en pantalla si falla el Fetch */}
                {error && (
                    <div className="max-w-md mx-auto mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center justify-center gap-2">
                        <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                        <span className="text-sm font-medium">{error}</span>
                    </div>
                )}

                {loading ? (
                    <div className="p-8 text-center text-gray-500">Cargando categorías...</div>
                ) : (
                    <div className="flex flex-col items-center gap-8">
                        
                        {/* Grilla Centrada y Equilibrada de Tarjetas */}
                        <div className="flex items-center justify-end gap-2 mb-6 w-full">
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
{/* Grilla de categorías según la vista seleccionada */}
{vista === 'mosaico' ? (
    <div
        style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 300px))',
            gap: '24px',
            alignItems: 'stretch',
            justifyContent: 'start',
            width: '100%',
        }}
    >
        {categorias.map((cat, idx) => {
            const catId = typeof cat === 'object' && cat?.id != null ? cat.id : idx;
            const catNombre = typeof cat === 'object' ? cat.nombre : String(cat);
            const catDesc = typeof cat === 'object' ? cat.descripcion : '';
            const estaAbierto = categoriaAbierta === catId;

            return (
                <button
                    key={catId}
                    type="button"
                    onClick={() => toggleCategoria(cat, catId)}
                    style={{
                        width: '100%',
                        maxWidth: '300px',
                        minHeight: '195px',
                        padding: '20px 24px',
                        borderRadius: '16px',
                        backgroundColor: '#ffffff',
                        border: estaAbierto ? '1px solid #0d9488' : '1px solid #e5e7eb',
                        boxShadow: estaAbierto
                            ? '0 0 0 3px rgba(13, 148, 136, 0.2)'
                            : '0 2px 6px rgba(15, 41, 74, 0.06)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        cursor: 'pointer',
                        textAlign: 'center',
                    }}
                >
                    <div className="p-2.5 rounded-full bg-teal-50">
                        {obtenerIcono(catNombre)}
                    </div>

                    <h3 className="font-bold text-gray-800 text-lg m-0">
                        {catNombre}
                    </h3>

                    {catDesc && (
                        <p className="text-xs text-gray-400 line-clamp-2 m-0">
                            {catDesc}
                        </p>
                    )}

                    <div className="mt-1 text-teal-600 flex items-center gap-1 text-xs font-semibold">
                        <span>{estaAbierto ? 'Ocultar' : 'Ver productos'}</span>
                        {estaAbierto ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                </button>
            );
        })}
    </div>
) : (
    <div className="flex flex-col gap-3 w-full">
        {categorias.map((cat, idx) => {
            const catId = typeof cat === 'object' && cat?.id ? cat.id : idx;
            const catNombre = typeof cat === 'object' ? cat.nombre : String(cat);
            const catDesc = typeof cat === 'object' ? cat.descripcion : '';
            const estaAbierto = categoriaAbierta === catId;

            return (
                <button
                    key={catId}
                    type="button"
                    onClick={() => toggleCategoria(cat, catId)}
                    style={{
                        backgroundColor: '#ffffff',
                        border: estaAbierto ? '1px solid #0d9488' : '1px solid #e2e8f0',
                        borderRadius: '12px',
                        padding: '12px 18px',
                        boxShadow: '0 2px 6px rgba(15, 41, 74, 0.05)',
                        display: 'flex',
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '16px',
                        width: '100%',
                        textAlign: 'left',
                        cursor: 'pointer',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0, flex: 1 }}>
                        <div className="p-2.5 rounded-full bg-teal-50 shrink-0">
                            {obtenerIcono(catNombre)}
                        </div>

                        <div style={{ minWidth: 0, flex: 1 }}>
                            <h3
                                style={{
                                    margin: 0,
                                    fontSize: '1rem',
                                    fontWeight: 700,
                                    color: '#0f294a',
                                }}
                            >
                                {catNombre}
                            </h3>
                            {catDesc && (
                                <p
                                    style={{
                                        margin: '2px 0 0 0',
                                        fontSize: '0.82rem',
                                        color: '#64748b',
                                        whiteSpace: 'nowrap',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                    }}
                                >
                                    {catDesc}
                                </p>
                            )}
                        </div>
                    </div>

                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            color: '#0d9488',
                            fontSize: '0.82rem',
                            fontWeight: 600,
                            flexShrink: 0,
                        }}
                    >
                        <span>{estaAbierto ? 'Ocultar' : 'Ver productos'}</span>
                        {estaAbierto ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                </button>
            );
        })}
    </div>
)}
                        {/* Panel Desplegable de Productos */}
                        {categoriaAbierta !== null && (
                            <div className="w-full max-w-5xl bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 animate-fadeIn mt-4">
                                {loadingProductos ? (
                                    <div className="text-center py-8 text-gray-500">Cargando productos de la categoría...</div>
                                ) : productosCategoria.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                                        {productosCategoria.map((prod, index) => (
                                            <div 
                                                key={prod.id ?? index}
                                                className="flex flex-col bg-gray-50 rounded-xl overflow-hidden border border-gray-100 hover:shadow-md transition-shadow"
                                            >
                                                {prod.url_imagen ? (
                                                    <img 
                                                        src={prod.url_imagen} 
                                                        alt={prod.nombre} 
                                                        className="w-full h-44 object-cover"
                                                    />
                                                ) : (
                                                    <div className="w-full h-44 bg-gray-200 flex items-center justify-center text-gray-400">
                                                        <Package className="w-10 h-10" />
                                                    </div>
                                                )}

                                                <div className="p-4 flex flex-col flex-grow justify-between">
                                                    <div>
                                                        <h4 className="font-bold text-gray-800 mb-1">{prod.nombre}</h4>
                                                        {prod.descripcion && (
                                                            <p className="text-xs text-gray-500 line-clamp-2 mb-2">
                                                                {prod.descripcion}
                                                            </p>
                                                        )}
                                                    </div>

                                                    {prod.precio !== undefined && (
    <p className="text-base font-extrabold text-teal-600">
    {prod.precio != null && Number(prod.precio) > 0 && !Number.isNaN(Number(prod.precio))
        ? `$${Number(prod.precio).toLocaleString('es-AR')}`
        : 'Consultar precio'}
    </p>
)}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-8 text-gray-400 italic">
                                        No hay productos registrados en esta categoría.
                                    </div>
                                )}
                            </div>
                        )}

                    </div>
                )}
            </div>
        </div>
    );
};

export default CategoriasPage;