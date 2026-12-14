package pl.edu.pwr.magazynownik_api.sections.dtos;

public record SectionTypeResponseDTO(Integer id, String code, String name, Boolean canBeRoot, Boolean isActive) {
}