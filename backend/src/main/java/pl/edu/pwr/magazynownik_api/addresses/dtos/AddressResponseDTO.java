package pl.edu.pwr.magazynownik_api.addresses.dtos;

import pl.edu.pwr.magazynownik_api.cities.dtos.CityResponseDTO;

public record AddressResponseDTO(
        Integer id,
        CityResponseDTO city,
        String postalCode,
        String street,
        String buildingNumber,
        String apartmentNumber
) {
}