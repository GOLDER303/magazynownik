package pl.edu.pwr.magazynownik_api.loans.dtos;

import pl.edu.pwr.magazynownik_api.enums.ReturnCondition;

import java.math.BigDecimal;
import java.time.Instant;

public record LoanReturnResponseDTO(
        Integer id,
        Integer loanLineId,
        BigDecimal quantity,
        ReturnCondition condition,
        Instant returnedAt,
        Integer receivedById,
        String comment
) {
}