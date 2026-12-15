package pl.edu.pwr.magazynownik_api.units;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.ColumnDefault;

@Getter
@Entity
@Table(name = "units", uniqueConstraints = @UniqueConstraint(name = "uq_unit_symbol", columnNames = "symbol"))
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Unit {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    private Integer id;

    @Size(max = 10)
    @NotNull
    @Column(name = "symbol", nullable = false, length = 10)
    @Setter
    private String symbol;

    @Size(max = 50)
    @NotNull
    @Column(name = "name", nullable = false, length = 50)
    @Setter
    private String name;

    @NotNull
    @ColumnDefault("false")
    @Column(name = "allows_fraction", nullable = false)
    @Setter
    private Boolean allowsFraction;

    @NotNull
    @ColumnDefault("true")
    @Column(name = "is_active", nullable = false)
    @Setter
    private Boolean isActive;

    public Unit(String symbol, String name, Boolean allowsFraction, Boolean isActive) {
        this.symbol = symbol;
        this.name = name;
        this.allowsFraction = allowsFraction != null && allowsFraction;
        this.isActive = isActive == null || isActive;
    }

}