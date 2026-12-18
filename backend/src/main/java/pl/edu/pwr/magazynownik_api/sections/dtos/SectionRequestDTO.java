package pl.edu.pwr.magazynownik_api.sections.dtos;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SectionRequestDTO(
        Integer parentSectionId,
        @NotNull @Size(max = 100) String sectionName,
        @NotNull Integer sectionTypeId,
        Boolean isActive
) {
}