package pl.edu.pwr.magazynownik_api.sections.dtos;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SectionTypeRequestDTO(
        @NotNull @Size(max = 30) String code,
        @NotNull @Size(max = 80) String name,
        Boolean canBeRoot,
        Boolean isActive
) {
}