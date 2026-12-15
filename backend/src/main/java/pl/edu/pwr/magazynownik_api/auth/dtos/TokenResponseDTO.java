package pl.edu.pwr.magazynownik_api.auth.dtos;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(
        name = "TokenResponse",
        description = "Bearer access token returned after successful authentication."
)
public record TokenResponseDTO(

        @Schema(
                description = "JWT access token. Supply it as an Authorization: Bearer token header on protected operations.",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        String accessToken

) {
}
