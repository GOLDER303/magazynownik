package pl.edu.pwr.magazynownik_api.sections.dtos;

import jakarta.validation.constraints.Size;

public record SectionPatchRequestDTO(
        Integer parentSectionId,
        @Size(max = 100) String sectionName,
        Integer sectionTypeId,
        Boolean isActive
) {
}