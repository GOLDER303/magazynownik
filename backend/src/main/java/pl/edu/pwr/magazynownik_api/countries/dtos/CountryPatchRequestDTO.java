package pl.edu.pwr.magazynownik_api.countries.dtos;

import jakarta.validation.constraints.Size;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(
        name = "CountryPatchRequest",
        description = "Optional fields to change on an existing country."
)
public record CountryPatchRequestDTO(

        @Schema(
                description = "New country code.",
                example = "PL"
        )
        @Size(max = 2)
        String code,

        @Schema(
                description = "New country display name.",
                example = "Poland"
        )
        @Size(max = 80)
        String name

) {
}