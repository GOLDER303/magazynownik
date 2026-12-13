package pl.edu.pwr.magazynownik_api.countries.dtos;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CountryRequestDTO(
        @NotNull @Size(max = 2) String code,
        @NotNull @Size(max = 80) String name
) {
}