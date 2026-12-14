package pl.edu.pwr.magazynownik_api.categories.dtos;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CategoryRequestDTO(
        Integer parentId,
        @NotNull @Size(max = 100) String name,
        Boolean isActive
) {
}