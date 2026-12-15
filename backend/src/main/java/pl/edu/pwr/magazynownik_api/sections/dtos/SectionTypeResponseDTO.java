package pl.edu.pwr.magazynownik_api.sections.dtos;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(
        name = "SectionTypeResponse",
        description = "Section type returned by the API."
)
public record SectionTypeResponseDTO(

        @Schema(
                description = "Section type identifier.",
                example = "1"
        )
        Integer id,

        @Schema(
                description = "Section type code.",
                example = "GENERAL"
        )
        String code,

        @Schema(
                description = "Section type display name.",
                example = "General storage"
        )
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