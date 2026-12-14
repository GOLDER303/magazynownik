package pl.edu.pwr.magazynownik_api.items.dtos;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import pl.edu.pwr.magazynownik_api.enums.ItemKind;

import java.math.BigDecimal;

public record ItemModelRequestDTO(
        @NotNull Integer categoryId,
        @NotNull @Size(max = 150) String name,
        @NotNull @Size(max = 50) String shortName,
        @NotNull ItemKind kind,
        @NotNull Integer unitId,
        @DecimalMin("0.000") @Digits(integer = 9, fraction = 3) BigDecimal minQuantity,
        String description,
        Boolean isActive
) {
}