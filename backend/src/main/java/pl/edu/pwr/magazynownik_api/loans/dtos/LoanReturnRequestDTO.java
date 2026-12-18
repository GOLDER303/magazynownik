package pl.edu.pwr.magazynownik_api.loans.dtos;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import pl.edu.pwr.magazynownik_api.enums.ReturnCondition;

import java.math.BigDecimal;

public record LoanReturnRequestDTO(
        @NotNull Integer loanLineId,
        @NotNull @DecimalMin(value = "0.000", inclusive = false) @Digits(integer = 9, fraction = 3) BigDecimal quantity,
        ReturnCondition condition,
        @NotNull Integer receivedById,
        String comment
) {
}