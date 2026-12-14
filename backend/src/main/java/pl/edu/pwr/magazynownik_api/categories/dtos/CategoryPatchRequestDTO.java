package pl.edu.pwr.magazynownik_api.categories.dtos;

import jakarta.validation.constraints.Size;

public record CategoryPatchRequestDTO(
        Integer parentId,
        @Size(max = 100) String name,
        Boolean isActive
) {
}