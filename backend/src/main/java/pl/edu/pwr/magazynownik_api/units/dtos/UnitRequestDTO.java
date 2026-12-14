package pl.edu.pwr.magazynownik_api.units.dtos;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UnitRequestDTO(
        @NotNull @Size(max = 10) String symbol,
        @NotNull @Size(max = 50) String name,
        Boolean allowsFraction,
        Boolean isActive
) {
}