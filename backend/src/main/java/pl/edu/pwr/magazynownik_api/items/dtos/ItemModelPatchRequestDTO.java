package pl.edu.pwr.magazynownik_api.items.dtos;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Size;
import pl.edu.pwr.magazynownik_api.enums.ItemKind;

import java.math.BigDecimal;

@Schema(
        name = "ItemModelPatchRequest",
        description = "Optional fields to change on an existing item model."
)
public record ItemModelPatchRequestDTO(

        @Schema(
                description = "New category identifier.",
                example = "1"
        )
        Integer categoryId,

        @Schema(
                description = "New item model display name.",
                example = "Safety helmet"
        )
        @Size(max = 150)
        String name,

        @Schema(
                description = "New short item model name.",
                example = "Helmet"
        )
        @Size(max = 50)
        String shortName,

        @Schema(
                description = "New item kind: serializable, returnable, or consumable.",
                example = "serializable"
        )
        ItemKind kind,

        @Schema(
                description = "New unit of measure identifier.",
                example = "1"
        )
        Integer unitId,

        @Schema(
                description = "New minimum quantity; must be non-negative and have at most 9 integer and 3 fractional digits.",
                example = "0.500"
        )
        @DecimalMin("0.000")
        @Digits(integer = 9, fraction = 3)
        BigDecimal minQuantity,

        @Schema(
                description = "New item model description."
        )
        String description,

        @Schema(
                description = "Whether the item model is active.",
                example = "true"
        )
        Boolean isActive

) {
}