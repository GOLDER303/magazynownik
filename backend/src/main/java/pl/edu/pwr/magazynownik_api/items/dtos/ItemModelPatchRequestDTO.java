package pl.edu.pwr.magazynownik_api.items.dtos;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Size;
import pl.edu.pwr.magazynownik_api.enums.ItemKind;

import java.math.BigDecimal;

public record ItemModelPatchRequestDTO(
        Integer categoryId,
        @Size(max = 150) String name,
        @Size(max = 50) String shortName,
        ItemKind kind,
        Integer unitId,
        @DecimalMin("0.000") @Digits(integer = 9, fraction = 3) BigDecimal minQuantity,
        String description,
        Boolean isActive
) {
}