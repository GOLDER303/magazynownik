package pl.edu.pwr.magazynownik_api.categories.dtos;

import jakarta.validation.constraints.Size;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(
        name = "CategoryPatchRequest",
        description = "Optional fields to change on an existing category."
)
public record CategoryPatchRequestDTO(

        @Schema(
                description = "New parent category identifier. Omit or set to null to leave the current parent unchanged.",
                example = "1"
        )
        Integer parentId,

        @Schema(
                description = "New category display name.",
                example = "Office supplies"
        )
        @Size(max = 100)
        String name,

        @Schema(
                description = "Whether the category is active.",
                example = "true"
        )
        Boolean isActive

) {
}