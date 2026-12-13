package pl.edu.pwr.magazynownik_api.countries;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CountryRepository extends JpaRepository<Country, Integer> {
    boolean existsByCode(String code);

    boolean existsByCodeAndIdNot(String code, Integer id);
}