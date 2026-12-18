package pl.edu.pwr.magazynownik_api.sections.dtos;

import jakarta.validation.constraints.NotNull;

public record SectionTypeParentRequestDTO(
        @NotNull Integer childTypeId,
        @NotNull Integer parentTypeId
) {
}