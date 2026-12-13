package pl.edu.pwr.magazynownik_api.cities;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
import pl.edu.pwr.magazynownik_api.addresses.Address;
import pl.edu.pwr.magazynownik_api.countries.Country;

import java.util.LinkedHashSet;
import java.util.Set;

@Getter
@Setter
@Entity
@Table(name = "cities", uniqueConstraints = @UniqueConstraint(name = "uq_city_country_name", columnNames = {"country_id", "name"}))
public class City {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    private Integer id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "country_id", nullable = false)
    private Country country;

    @Size(max = 100)
    @NotNull
    @Column(name = "name", nullable = false, length = 100)
    private String name;

    @OneToMany(mappedBy = "city")
    private Set<Address> addresses = new LinkedHashSet<>();
}