package pl.edu.pwr.magazynownik_api.addresses.dtos;

import jakarta.validation.constraints.Size;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(
        name = "AddressPatchRequest",
        description = "Optional fields to change on an existing address."
)
public record AddressPatchRequestDTO(

        @Schema(
                description = "New city identifier.",
                example = "1"
        )
        Integer cityId,

        @Schema(
                description = "New postal or ZIP code.",
                example = "50-001"
        )
        @Size(max = 10)
        String postalCode,

        @Schema(
                description = "New street name.",
                example = "Plac Grunwaldzki"
        )
        @Size(max = 150)
        String street,

        @Schema(
                description = "New building number.",
                example = "12A"
        )
        @Size(max = 20)
        String buildingNumber,

        @Schema(
                description = "New apartment or unit number.",
                example = "4"
        )
        @Size(max = 20)
        String apartmentNumber

) {
}