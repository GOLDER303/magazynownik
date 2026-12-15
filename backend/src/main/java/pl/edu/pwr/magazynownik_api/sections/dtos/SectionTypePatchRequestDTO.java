package pl.edu.pwr.magazynownik_api.sections.dtos;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Size;

@Schema(
        name = "SectionTypePatchRequest",
        description = "Optional fields to change on an existing section type."
)
public record SectionTypePatchRequestDTO(

        @Schema(
                description = "New unique section type code.",
                example = "GENERAL"
        )
        @Size(max = 30)
        String code,

        @Schema(
                description = "New section type display name.",
                example = "General storage"
        )
        @Size(max = 80)
        String name,

        @Schema(
                description = "Whether sections of this type may be at the root of the section hierarchy.",
                example = "false"
        )
        Boolean canBeRoot,

        @Schema(
                description = "Whether the section type is active.",
                example = "true"
        )
        Boolean isActive

) {
}