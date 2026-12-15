package pl.edu.pwr.magazynownik_api.cities.dtos;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(
        name = "CityRequest",
        description = "Fields required to create a city."
)
public record CityRequestDTO(

        @Schema(
                description = "Identifier of the country containing this city.",
                example = "1",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull
        Integer countryId,

        @Schema(
                description = "City name.",
                example = "Wroclaw",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull
        @Size(max = 100)
        String name

) {
}