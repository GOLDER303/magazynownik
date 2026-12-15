package pl.edu.pwr.magazynownik_api.items.dtos;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import pl.edu.pwr.magazynownik_api.enums.ItemKind;

import java.math.BigDecimal;

@Schema(
        name = "ItemModelRequest",
        description = "Fields used to create an item model in the warehouse catalog."
)
public record ItemModelRequestDTO(

        @Schema(
                description = "Identifier of the category containing this model.",
                example = "1",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull
        Integer categoryId,

        @Schema(
                description = "Item model display name.",
                example = "Safety helmet",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull
        @Size(max = 150)
        String name,

        @Schema(
                description = "Short item model name.",
                example = "Helmet",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull
        @Size(max = 50)
        String shortName,

        @Schema(
                description = "Item kind: serializable, returnable, or consumable.",
                example = "serializable",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull
        ItemKind kind,

        @Schema(
                description = "Identifier of the unit of measure.",
                example = "1",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull
        Integer unitId,

        @Schema(
                description = "Minimum quantity (the system will send an alert when the quantity drops below this number); must be non-negative and have at most 9 integer and 3 fractional digits.",
                example = "0.500"
        )
        @DecimalMin("0.000")
        @Digits(integer = 9, fraction = 3)
        BigDecimal minQuantity,

        @Schema(
                description = "Optional description of the item model."
        )
        String description,

        @Schema(
                description = "Whether the item model is active.",
                example = "true"
        )
        Boolean isActive

) {
}