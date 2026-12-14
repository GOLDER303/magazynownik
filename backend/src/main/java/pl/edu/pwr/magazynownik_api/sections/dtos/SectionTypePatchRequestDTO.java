package pl.edu.pwr.magazynownik_api.sections.dtos;

import jakarta.validation.constraints.Size;

public record SectionTypePatchRequestDTO(
        @Size(max = 30) String code,
        @Size(max = 80) String name,
        Boolean canBeRoot,
        Boolean isActive
) {
}