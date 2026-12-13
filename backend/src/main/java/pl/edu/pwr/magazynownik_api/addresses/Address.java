package pl.edu.pwr.magazynownik_api.addresses;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
import pl.edu.pwr.magazynownik_api.cities.City;
import pl.edu.pwr.magazynownik_api.users.AppUser;

import java.util.LinkedHashSet;
import java.util.Set;

@Getter
@Setter
@Entity
@Table(name = "addresses")
public class Address {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    private Integer id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "city_id", nullable = false)
    private City city;

    @Size(max = 10)
    @NotNull
    @Column(name = "postal_code", nullable = false, length = 10)
    private String postalCode;

    @Size(max = 150)
    @Column(name = "street", length = 150)
    private String street;

    @Size(max = 20)
    @NotNull
    @Column(name = "building_number", nullable = false, length = 20)
    private String buildingNumber;

    @Size(max = 20)
    @Column(name = "apartment_number", length = 20)
    private String apartmentNumber;

    @OneToMany(mappedBy = "address")
    private Set<AppUser> appUsers = new LinkedHashSet<>();
}