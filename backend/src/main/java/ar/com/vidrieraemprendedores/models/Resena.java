package ar.com.vidrieraemprendedores.models;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "resenas")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Resena {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "producto_id", nullable = false)
    private Producto producto;

    @ManyToOne
    @JoinColumn(name = "emprendedor_id", nullable = false)
    private Emprendedor emprendedor;

    private String nombreCliente;
    private String emailCliente;

    @Column(nullable = false)
    private Integer puntuacion; // 1-5

    @Column(length = 500)
    private String comentario;

    @Column(nullable = false, updatable = false)
    private LocalDateTime fecha;

    private String respuestaEmprendedor;
    private LocalDateTime fechaRespuesta;

    @Column(nullable = false)
    private Boolean aprobada = false;

    @PrePersist
    protected void onCreate() {
        this.fecha = LocalDateTime.now();
        if (this.aprobada == null) {
            this.aprobada = false;
        }
    }
}