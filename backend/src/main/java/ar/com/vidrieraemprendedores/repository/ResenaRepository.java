package ar.com.vidrieraemprendedores.repository;

import ar.com.vidrieraemprendedores.models.Resena;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ResenaRepository extends JpaRepository<Resena, Long> {

    List<Resena> findByEmprendedorIdOrderByFechaDesc(Long emprendedorId);

    List<Resena> findByProductoIdOrderByFechaDesc(Long productoId);

    @Query("SELECT AVG(r.puntuacion) FROM Resena r WHERE r.emprendedor.id = :emprendedorId AND r.aprobada = true")
    Double calcularPromedioPorEmprendedor(@Param("emprendedorId") Long emprendedorId);

    @Query("SELECT COUNT(r) FROM Resena r WHERE r.emprendedor.id = :emprendedorId AND r.aprobada = true")
    Long contarResenasPorEmprendedor(@Param("emprendedorId") Long emprendedorId);
}