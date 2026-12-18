package pl.edu.pwr.magazynownik_api.loans.dtos;

import java.math.BigDecimal;
import java.util.List;

public record LoanLineResponseDTO(Integer id, Integer itemId, BigDecimal quantityIssued, List<LoanReturnResponseDTO> returns) {
}