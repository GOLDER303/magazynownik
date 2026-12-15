package pl.edu.pwr.magazynownik_api.categories.dtos;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(
        name = "CategoryResponse",
        description = "Category returned by the API."
)
public record CategoryResponseDTO(

        @Schema(
                description = "Category identifier.",
                example = "1"
        )
        Integer id,

        @Schema(
                description = "Parent category identifier, or null for a top-level category.",
                example = "2"
        )
        Integer parentId,

        @Schema(
                description = "Category display name.",
                example = "Office supplies"
        )
        String name,

        @Schema(
                description = "Whether the category is active.",
                example = "true"
        )
        Boolean isActive

) {
}