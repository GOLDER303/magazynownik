package pl.edu.pwr.magazynownik_api.cities.dtos;

import jakarta.validation.constraints.Size;

public record CityPatchRequestDTO(
        Integer countryId,
        @Size(max = 100) String name
) {
}