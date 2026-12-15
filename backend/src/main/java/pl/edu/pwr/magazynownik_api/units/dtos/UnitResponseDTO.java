package pl.edu.pwr.magazynownik_api.units.dtos;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(
        name = "UnitResponse",
        description = "Unit of measure returned by the API."
)
public record UnitResponseDTO(

        @Schema(
                description = "Unit identifier.",
                example = "1"
        )
        Integer id,

        @Schema(
                description = "Unit symbol.",
                example = "kg"
        )
        String symbol,

        @Schema(
                description = "Unit display name.",
                example = "Kilogram"
        )
        String name,

        @Schema(
                description = "Whether quantities in this unit may be fractional.",
                example = "true"
        )
        Boolean allowsFraction,

        @Schema(
                description = "Whether the unit is active.",
                example = "true"
        )
        Boolean isActive

) {
}