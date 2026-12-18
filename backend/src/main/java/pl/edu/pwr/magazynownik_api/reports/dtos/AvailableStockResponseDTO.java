package pl.edu.pwr.magazynownik_api.reports.dtos;

import pl.edu.pwr.magazynownik_api.enums.ItemKind;

import java.math.BigDecimal;

public record AvailableStockResponseDTO(
        Integer itemId,
        Integer itemModelId,
        String modelName,
        String modelShortName,
        ItemKind kind,
        String unitSymbol,
        String serialNumber,
        Integer sectionId,
        String sectionName,
        BigDecimal quantityTotal,
        BigDecimal quantityOnLoan,
        BigDecimal quantityAvailable
) {
}