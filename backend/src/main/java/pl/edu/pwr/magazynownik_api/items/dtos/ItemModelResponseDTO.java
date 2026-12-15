package pl.edu.pwr.magazynownik_api.items.dtos;

import io.swagger.v3.oas.annotations.media.Schema;
import pl.edu.pwr.magazynownik_api.enums.ItemKind;

import java.math.BigDecimal;

@Schema(
        name = "ItemModelResponse",
        description = "Item model returned by the API."
)
public record ItemModelResponseDTO(

        @Schema(
                description = "Item model identifier.",
                example = "1"
        )
        Integer id,

        @Schema(
                description = "Category identifier.",
                example = "1"
        )
        Integer categoryId,

        @Schema(
                description = "Item model display name.",
                example = "Safety helmet"
        )
        String name,

        @Schema(
                description = "Short item model name.",
                example = "Helmet"
        )
        String shortName,

        @Schema(
                description = "Item kind: serializable, returnable, or consumable.",
                example = "serializable"
        )
        ItemKind kind,

        @Schema(
                description = "Unit of measure identifier (the system will send an alert when the quantity drops below this number).",
                example = "1"
        )
        Integer unitId,

        @Schema(
                description = "Minimum quantity.",
                example = "0.500"
        )
        BigDecimal minQuantity,

        @Schema(
                description = "Item model description."
        )
        String description,

        @Schema(
                description = "Whether the item model is active.",
                example = "true"
        )
        Boolean isActive

) {
}