package pl.edu.pwr.magazynownik_api.items.dtos;

import java.math.BigDecimal;
import java.time.Instant;

public record ItemResponseDTO(
        Integer id,
        Integer itemModelId,
        Integer sectionId,
        String serialNumber,
        BigDecimal quantity,
        Boolean isActive,
        Long version,
        Instant createdAt
) {
}