package pl.edu.pwr.magazynownik_api.cities.dtos;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CityRequestDTO(
        @NotNull Integer countryId,
        @NotNull @Size(max = 100) String name
) {
}