package pl.edu.pwr.magazynownik_api.reports.dtos;

import java.math.BigDecimal;

public record LowStockAlertResponseDTO(
        Integer itemModelId,
        String modelName,
        String modelShortName,
        String categoryName,
        String unitSymbol,
        BigDecimal minQuantity,
        BigDecimal quantityTotal,
        BigDecimal quantityAvailable,
        BigDecimal quantityMissing
) {
}