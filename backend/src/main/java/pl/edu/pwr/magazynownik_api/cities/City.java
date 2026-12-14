package pl.edu.pwr.magazynownik_api.cities;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import pl.edu.pwr.magazynownik_api.addresses.Address;
import pl.edu.pwr.magazynownik_api.countries.Country;

import java.util.LinkedHashSet;
import java.util.Set;

@Getter
@Entity
@Table(name = "cities", uniqueConstraints = @UniqueConstraint(name = "uq_city_country_name", columnNames = {"country_id", "name"}))
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class City {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    private Integer id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "country_id", nullable = false)
    @Setter
    private Country country;

    @Size(max = 100)
    @NotNull
    @Column(name = "name", nullable = false, length = 100)
    @Setter
    private String name;

    @OneToMany(mappedBy = "city")
    private Set<Address> addresses = new LinkedHashSet<>();

    public City(Country country, String name) {
        this.country = country;
        this.name = name;
    }
}