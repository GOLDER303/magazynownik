package pl.edu.pwr.magazynownik_api.items.dtos;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ItemPatchRequestDTO(
        Integer itemModelId,
        Integer sectionId,
        @Size(max = 100) String serialNumber,
        @DecimalMin("0.000") @Digits(integer = 9, fraction = 3) BigDecimal quantity,
        Boolean isActive,
        @NotNull Long version
) {
}