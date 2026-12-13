package pl.edu.pwr.magazynownik_api.cities;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CityRepository extends JpaRepository<City, Integer> {
    boolean existsByCountry_IdAndName(Integer countryId, String name);

    boolean existsByCountry_IdAndNameAndIdNot(Integer countryId, String name, Integer id);

    boolean existsByCountry_Id(Integer countryId);
}