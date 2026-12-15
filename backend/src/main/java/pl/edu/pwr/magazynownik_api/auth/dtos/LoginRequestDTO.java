package pl.edu.pwr.magazynownik_api.auth.dtos;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(
        name = "LoginRequest",
        description = "Credentials used to obtain a bearer access token."
)
public record LoginRequestDTO(

        @Schema(
                description = "Account login.",
                example = "sample_user"
        )
        String login,

        @Schema(
                description = "Account password. Do not send real credentials to shared Swagger instances.",
                format = "password"
        )
        String password

) {
}
