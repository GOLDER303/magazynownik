package pl.edu.pwr.magazynownik_api.loans.dtos;

import pl.edu.pwr.magazynownik_api.enums.LoanStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record LoanResponseDTO(
        Integer id,
        Integer issuedById,
        Integer borrowerId,
        Instant issuedAt,
        LocalDate dueDate,
        Instant settledAt,
        LoanStatus status,
        String remarks,
        List<LoanLineResponseDTO> lines
) {
}