package pl.edu.pwr.magazynownik_api.addresses.dtos;

import jakarta.validation.constraints.Size;

public record AddressPatchRequestDTO(
        Integer cityId,
        @Size(max = 10) String postalCode,
        @Size(max = 150) String street,
        @Size(max = 20) String buildingNumber,
        @Size(max = 20) String apartmentNumber
) {
}