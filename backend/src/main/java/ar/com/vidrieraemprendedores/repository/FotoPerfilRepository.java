package ar.com.vidrieraemprendedores.repository;

import ar.com.vidrieraemprendedores.models.FotoPerfil;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface FotoPerfilRepository extends MongoRepository<FotoPerfil, String> {

    Optional<FotoPerfil> findByEmprendedorId(Long emprendedorId);

    void deleteByEmprendedorId(Long emprendedorId);
}