package pl.edu.pwr.magazynownik_api.units.dtos;

import jakarta.validation.constraints.Size;

public record UnitPatchRequestDTO(
        @Size(max = 10) String symbol,
        @Size(max = 50) String name,
        Boolean allowsFraction,
        Boolean isActive
) {
}