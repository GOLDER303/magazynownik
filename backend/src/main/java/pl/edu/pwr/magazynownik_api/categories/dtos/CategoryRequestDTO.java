package pl.edu.pwr.magazynownik_api.categories.dtos;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(
        name = "CategoryRequest",
        description = "Fields used to create a category."
)
public record CategoryRequestDTO(

        @Schema(
                description = "Parent category identifier; omit or use null for a top-level category.",
                example = "1"
        )
        Integer parentId,

        @Schema(
                description = "Category display name.",
                example = "Office supplies",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull
        @Size(max = 100)
        String name,

        @Schema(
                description = "Whether the category is active.",
                example = "true"
        )
        Boolean isActive

) {
}