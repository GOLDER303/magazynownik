package pl.edu.pwr.magazynownik_api.items.dtos;

import java.math.BigDecimal;

public record ItemAvailabilityResponseDTO(Integer itemId, BigDecimal availableQuantity) {
}