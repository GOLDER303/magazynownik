package pl.edu.pwr.magazynownik_api.addresses;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import pl.edu.pwr.magazynownik_api.cities.City;
import pl.edu.pwr.magazynownik_api.users.AppUser;

import java.util.LinkedHashSet;
import java.util.Set;

@Getter
@Entity
@Table(name = "addresses")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Address {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    private Integer id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "city_id", nullable = false)
    @Setter
    private City city;

    @Size(max = 10)
    @NotNull
    @Column(name = "postal_code", nullable = false, length = 10)
    @Setter
    private String postalCode;

    @Size(max = 150)
    @Column(name = "street", length = 150)
    @Setter
    private String street;

    @Size(max = 20)
    @NotNull
    @Column(name = "building_number", nullable = false, length = 20)
    @Setter
    private String buildingNumber;

    @Size(max = 20)
    @Column(name = "apartment_number", length = 20)
    @Setter
    private String apartmentNumber;

    @OneToMany(mappedBy = "address")
    private Set<AppUser> appUsers = new LinkedHashSet<>();

    public Address(City city, String postalCode, String street, String buildingNumber, String apartmentNumber) {
        this.city = city;
        this.postalCode = postalCode;
        this.street = street;
        this.buildingNumber = buildingNumber;
        this.apartmentNumber = apartmentNumber;
    }
}