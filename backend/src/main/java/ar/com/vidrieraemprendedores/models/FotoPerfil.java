package ar.com.vidrieraemprendedores.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "fotos_perfil")
public class FotoPerfil {

    @Id
    private String id;

    private Long emprendedorId;  // referencia manual (no @DBRef)

    private String imagenBase64;  // data:image/jpeg;base64,...

    private String contentType;   // image/jpeg, image/png, etc.

    private Long tamaño;          // en bytes

    public FotoPerfil() {}

    // Getters y setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public Long getEmprendedorId() { return emprendedorId; }
    public void setEmprendedorId(Long emprendedorId) { this.emprendedorId = emprendedorId; }
    public String getImagenBase64() { return imagenBase64; }
    public void setImagenBase64(String imagenBase64) { this.imagenBase64 = imagenBase64; }
    public String getContentType() { return contentType; }
    public void setContentType(String contentType) { this.contentType = contentType; }
    public Long getTamaño() { return tamaño; }
    public void setTamaño(Long tamaño) { this.tamaño = tamaño; }
}