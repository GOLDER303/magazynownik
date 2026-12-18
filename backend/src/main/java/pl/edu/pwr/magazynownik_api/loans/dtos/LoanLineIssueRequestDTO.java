package pl.edu.pwr.magazynownik_api.loans.dtos;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record LoanLineIssueRequestDTO(
        @NotNull Integer itemId,
        @NotNull @DecimalMin(value = "0.000", inclusive = false) @Digits(integer = 9, fraction = 3) BigDecimal quantity
) {
}