package pl.edu.pwr.magazynownik_api.countries.dtos;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(
        name = "CountryRequest",
        description = "Fields required to create a country."
)
public record CountryRequestDTO(

        @Schema(
                description = "Country code.",
                example = "PL",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull
        @Size(max = 2)
        String code,

        @Schema(
                description = "Country display name.",
                example = "Poland",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull
        @Size(max = 80)
        String name

) {
}