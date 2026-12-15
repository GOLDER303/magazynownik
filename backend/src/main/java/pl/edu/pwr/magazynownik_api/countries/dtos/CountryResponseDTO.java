package pl.edu.pwr.magazynownik_api.countries.dtos;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(
        name = "CountryResponse",
        description = "Country returned by the API."
)
public record CountryResponseDTO(

        @Schema(
                description = "Country identifier.",
                example = "1"
        )
        Integer id,

        @Schema(
                description = "Country code.",
                example = "PL"
        )
        String code,

        @Schema(
                description = "Country display name.",
                example = "Poland"
        )
        String name

) {
}