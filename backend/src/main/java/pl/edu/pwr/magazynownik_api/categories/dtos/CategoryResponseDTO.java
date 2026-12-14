package pl.edu.pwr.magazynownik_api.categories.dtos;

public record CategoryResponseDTO(Integer id, Integer parentId, String name, Boolean isActive) {
}