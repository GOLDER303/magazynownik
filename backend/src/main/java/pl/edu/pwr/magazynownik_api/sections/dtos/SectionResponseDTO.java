package pl.edu.pwr.magazynownik_api.sections.dtos;

public record SectionResponseDTO(Integer id, Integer parentSectionId, String sectionName, Integer sectionTypeId, Boolean isActive) {
}