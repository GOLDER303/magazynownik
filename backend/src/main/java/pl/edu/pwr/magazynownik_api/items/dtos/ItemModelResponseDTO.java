package pl.edu.pwr.magazynownik_api.items.dtos;

import pl.edu.pwr.magazynownik_api.enums.ItemKind;

import java.math.BigDecimal;

public record ItemModelResponseDTO(
        Integer id,
        Integer categoryId,
        String name,
        String shortName,
        ItemKind kind,
        Integer unitId,
        BigDecimal minQuantity,
        String description,
        Boolean isActive
) {
}