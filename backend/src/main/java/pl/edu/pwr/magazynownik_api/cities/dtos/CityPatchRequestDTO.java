package pl.edu.pwr.magazynownik_api.cities.dtos;

import jakarta.validation.constraints.Size;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(
        name = "CityPatchRequest",
        description = "Optional fields to change on an existing city."
)
public record CityPatchRequestDTO(

        @Schema(
                description = "New country identifier.",
                example = "1"
        )
        Integer countryId,

        @Schema(
                description = "New city name.",
                example = "Wroclaw"
        )
        @Size(max = 100)
        String name
) {
}