package pl.edu.pwr.magazynownik_api.units.dtos;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@Schema(
        name = "UnitRequest",
        description = "Fields required to create a unit of measure."
)
public record UnitRequestDTO(

        @Schema(
                description = "Unit symbol.",
                example = "kg",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull
        @Size(max = 10)
        String symbol,

        @Schema(
                description = "Unit display name.",
                example = "Kilogram",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull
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