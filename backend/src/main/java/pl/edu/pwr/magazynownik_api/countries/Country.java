package pl.edu.pwr.magazynownik_api.countries;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import pl.edu.pwr.magazynownik_api.cities.City;

import java.util.LinkedHashSet;
import java.util.Set;

@Getter
@Entity
@Table(name = "countries", uniqueConstraints = @UniqueConstraint(name = "uq_country_code", columnNames = "code"))
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Country {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    private Integer id;

    @Size(max = 2)
    @NotNull
    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "code", nullable = false, length = 2)
    @Setter
    private String code;

    @Size(max = 80)
    @NotNull
    @Column(name = "name", nullable = false, length = 80)
    @Setter
    private String name;

    @OneToMany(mappedBy = "country")
    private Set<City> cities = new LinkedHashSet<>();

    public Country(String code, String name) {
        this.code = code;
        this.name = name;
    }
}