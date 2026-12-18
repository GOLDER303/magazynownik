package pl.edu.pwr.magazynownik_api.reports.dtos;

import pl.edu.pwr.magazynownik_api.enums.LoanStatus;

import java.time.Instant;
import java.time.LocalDate;

public record OverdueLoanResponseDTO(
        Integer loanId,
        LoanStatus status,
        Instant issuedAt,
        LocalDate dueDate,
        Integer daysOverdue,
        Integer borrowerId,
        String borrowerFirstName,
        String borrowerLastName,
        String borrowerContact,
        String issuedByName,
        Integer openLines
) {
}