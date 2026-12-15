package pl.edu.pwr.magazynownik_api.addresses.dtos;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(
        name = "AddressRequest",
        description = "Fields required to create a postal address."
)
public record AddressRequestDTO(

        @Schema(
                description = "Identifier of the city containing this address.",
                example = "1",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull
        Integer cityId,

        @Schema(
                description = "Postal or ZIP code.",
                example = "50-001",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull
        @Size(max = 10)
        String postalCode,

        @Schema(
                description = "Street name.",
                example = "Plac Grunwaldzki"
        )
        @Size(max = 150)
        String street,

        @Schema(
                description = "Building number.",
                example = "12A",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull
        @Size(max = 20)
        String buildingNumber,

        @Schema(
                description = "Apartment or unit number, when applicable.",
                example = "4"
        )
        @Size(max = 20)
        String apartmentNumber

) {
}