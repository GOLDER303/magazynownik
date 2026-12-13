package pl.edu.pwr.magazynownik_api.cities;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pl.edu.pwr.magazynownik_api.addresses.AddressRepository;
import pl.edu.pwr.magazynownik_api.cities.dtos.CityRequestDTO;
import pl.edu.pwr.magazynownik_api.cities.dtos.CityPatchRequestDTO;
import pl.edu.pwr.magazynownik_api.cities.dtos.CityResponseDTO;
import pl.edu.pwr.magazynownik_api.countries.dtos.CountryResponseDTO;
import pl.edu.pwr.magazynownik_api.countries.Country;
import pl.edu.pwr.magazynownik_api.countries.CountryRepository;

import java.util.List;

@Service
public class CityService {
    private final CityRepository cityRepository;
    private final CountryRepository countryRepository;
    private final AddressRepository addressRepository;

    public CityService(CityRepository cityRepository, CountryRepository countryRepository, AddressRepository addressRepository) {
        this.cityRepository = cityRepository;
        this.countryRepository = countryRepository;
        this.addressRepository = addressRepository;
    }

    @Transactional(readOnly = true)
    public List<CityResponseDTO> getAll() {
        return cityRepository.findAll().stream()
                .map(this::toCityResponseDTO)
                .toList();
    }

    @Transactional(readOnly = true)
    public CityResponseDTO getById(Integer id) {
        return toCityResponseDTO(findCity(id));
    }

    @Transactional
    public CityResponseDTO create(CityRequestDTO request) {
        Country country = findCountry(request.countryId());

        if (cityRepository.existsByCountry_IdAndName(request.countryId(), request.name())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "City name already exists in this country");
        }

        City city = new City();
        city.setCountry(country);
        city.setName(request.name());

        return toCityResponseDTO(cityRepository.saveAndFlush(city));
    }

    @Transactional
    public CityResponseDTO update(Integer id, CityPatchRequestDTO request) {
        City city = findCity(id);

        Country country = request.countryId() == null ? city.getCountry() : findCountry(request.countryId());
        String name = request.name() == null ? city.getName() : request.name();

        if (cityRepository.existsByCountry_IdAndNameAndIdNot(country.getId(), name, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "City name already exists in this country");
        }

        if (request.countryId() != null) {
            city.setCountry(country);
        }
        if (request.name() != null) {
            city.setName(name);
        }
        return toCityResponseDTO(cityRepository.saveAndFlush(city));
    }

    @Transactional
    public void delete(Integer id) {
        City city = findCity(id);

        if (addressRepository.existsByCity_Id(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "City is referenced by addresses");
        }

        cityRepository.delete(city);
    }

    private City findCity(Integer id) {
        return cityRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "City not found"));
    }

    private Country findCountry(Integer id) {
        return countryRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Country not found"));
    }

    private CityResponseDTO toCityResponseDTO(City city) {
        Country country = city.getCountry();

        CountryResponseDTO countryResponse = new CountryResponseDTO(country.getId(), country.getCode(), country.getName());

        return new CityResponseDTO(city.getId(), countryResponse, city.getName());
    }
}