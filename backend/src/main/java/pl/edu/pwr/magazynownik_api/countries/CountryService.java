package pl.edu.pwr.magazynownik_api.countries;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pl.edu.pwr.magazynownik_api.cities.CityRepository;
import pl.edu.pwr.magazynownik_api.countries.dtos.CountryPatchRequestDTO;
import pl.edu.pwr.magazynownik_api.countries.dtos.CountryRequestDTO;
import pl.edu.pwr.magazynownik_api.countries.dtos.CountryResponseDTO;

import java.util.List;

@Service
public class CountryService {
    private final CountryRepository countryRepository;
    private final CityRepository cityRepository;

    public CountryService(CountryRepository countryRepository, CityRepository cityRepository) {
        this.countryRepository = countryRepository;
        this.cityRepository = cityRepository;
    }

    @Transactional(readOnly = true)
    public List<CountryResponseDTO> getAll() {
        return countryRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public CountryResponseDTO getById(Integer id) {
        return toResponse(findCountry(id));
    }

    @Transactional
    public CountryResponseDTO create(CountryRequestDTO request) {
        if (countryRepository.existsByCode(request.code())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Country code already exists");
        }

        Country country = new Country();
        country.setCode(request.code());
        country.setName(request.name());

        return toResponse(countryRepository.saveAndFlush(country));
    }

    @Transactional
    public CountryResponseDTO update(Integer id, CountryPatchRequestDTO request) {
        Country country = findCountry(id);

        if (request.code() != null) {
            if (countryRepository.existsByCodeAndIdNot(request.code(), id)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Country code already exists");
            }

            country.setCode(request.code());
        }

        if (request.name() != null) {
            country.setName(request.name());
        }

        return toResponse(countryRepository.saveAndFlush(country));
    }

    @Transactional
    public void delete(Integer id) {
        Country country = findCountry(id);

        if (cityRepository.existsByCountry_Id(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Country is referenced by cities");
        }

        countryRepository.delete(country);
    }

    private Country findCountry(Integer id) {
        return countryRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Country not found"));
    }

    private CountryResponseDTO toResponse(Country country) {
        return new CountryResponseDTO(country.getId(), country.getCode(), country.getName());
    }
}