package pl.edu.pwr.magazynownik_api.cities.dtos;

import pl.edu.pwr.magazynownik_api.countries.dtos.CountryResponseDTO;

public record CityResponseDTO(Integer id, CountryResponseDTO country, String name) {
}