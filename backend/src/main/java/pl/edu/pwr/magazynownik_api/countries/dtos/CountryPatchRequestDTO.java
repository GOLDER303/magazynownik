package pl.edu.pwr.magazynownik_api.countries.dtos;

import jakarta.validation.constraints.Size;

public record CountryPatchRequestDTO(
        @Size(max = 2) String code,
        @Size(max = 80) String name
) {
}