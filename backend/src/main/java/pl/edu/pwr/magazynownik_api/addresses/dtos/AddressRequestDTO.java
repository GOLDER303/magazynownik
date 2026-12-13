package pl.edu.pwr.magazynownik_api.addresses.dtos;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AddressRequestDTO(
        @NotNull Integer cityId,
        @NotNull @Size(max = 10) String postalCode,
        @Size(max = 150) String street,
        @NotNull @Size(max = 20) String buildingNumber,
        @Size(max = 20) String apartmentNumber
) {
}