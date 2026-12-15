package pl.edu.pwr.magazynownik_api.units.dtos;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Size;

@Schema(
        name = "UnitPatchRequest",
        description = "Optional fields to change on an existing unit of measure."
)
public record UnitPatchRequestDTO(

        @Schema(
                description = "New unit symbol.",
                example = "kg"
        )
        @Size(max = 10)
        String symbol,

        @Schema(
                description = "New unit display name.",
                example = "Kilogram"
        )
        @Size(max = 50)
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