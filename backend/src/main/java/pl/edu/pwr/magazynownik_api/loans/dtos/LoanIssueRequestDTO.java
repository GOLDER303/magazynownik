package pl.edu.pwr.magazynownik_api.loans.dtos;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.List;

public record LoanIssueRequestDTO(
        @NotNull Integer issuedById,
        @NotNull Integer borrowerId,
        LocalDate dueDate,
        String remarks,
        @NotEmpty List<@Valid LoanLineIssueRequestDTO> lines
) {
}