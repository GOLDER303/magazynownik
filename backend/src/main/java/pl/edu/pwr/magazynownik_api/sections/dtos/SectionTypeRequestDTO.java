package pl.edu.pwr.magazynownik_api.sections.dtos;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@Schema(
        name = "SectionTypeRequest",
        description = "Fields required to create a section type."
)
public record SectionTypeRequestDTO(

        @Schema(
                description = "Unique section type code.",
                example = "GENERAL",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull
        @Size(max = 30)
        String code,

        @Schema(
                description = "Section type display name.",
                example = "General storage",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull
        @Size(max = 80)
        String name,

        @Schema(
                description = "Whether sections of this type may be at the root of the section hierarchy.",
                example = "true"
        )
        Boolean canBeRoot,

        @Schema(
                description = "Whether the section type is active.",
                example = "true"
        )
        Boolean isActive

) {
}