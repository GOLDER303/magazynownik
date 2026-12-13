package pl.edu.pwr.magazynownik_api.addresses;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AddressRepository extends JpaRepository<Address, Integer> {
    boolean existsByCity_Id(Integer cityId);
}