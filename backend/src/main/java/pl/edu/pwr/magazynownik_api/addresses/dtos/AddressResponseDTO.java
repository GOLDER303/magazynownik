package pl.edu.pwr.magazynownik_api.addresses.dtos;

import io.swagger.v3.oas.annotations.media.Schema;
import pl.edu.pwr.magazynownik_api.cities.dtos.CityResponseDTO;

@Schema(
        name = "AddressResponse",
        description = "Postal address returned by the API."
)
public record AddressResponseDTO(

        @Schema(
                description = "Address identifier.",
                example = "1"
        )
        Integer id,

        @Schema(
                description = "City associated with the address."
        )
        CityResponseDTO city,

        @Schema(
                description = "Postal or ZIP code.",
                example = "50-001"
        )
        String postalCode,

        @Schema(
                description = "Street name.",
                example = "Plac Grunwaldzki"
        )
        String street,

        @Schema(
                description = "Building number.",
                example = "12A"
        )
        String buildingNumber,

        @Schema(
                description = "Apartment or unit number, when applicable.",
                example = "4"
        )
        String apartmentNumber

) {
}