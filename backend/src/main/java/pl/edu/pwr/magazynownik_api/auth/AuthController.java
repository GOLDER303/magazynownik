package pl.edu.pwr.magazynownik_api.auth;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;
import pl.edu.pwr.magazynownik_api.auth.dtos.LoginRequestDTO;
import pl.edu.pwr.magazynownik_api.auth.dtos.TokenResponseDTO;

@RestController
@RequestMapping("/auth")
@Tag(name = "Authentication", description = "Login and current-user authentication operations.")
public class AuthController {

    private final JwtTokenService jwtTokenService;
    private final AuthenticationManager authenticationManager;

    public AuthController(JwtTokenService jwtTokenService, AuthenticationManager authenticationManager) {
        this.jwtTokenService = jwtTokenService;
        this.authenticationManager = authenticationManager;
    }

    @PostMapping("/login")
    @Operation(summary = "Log in", description = "Authenticates a login and password and returns a JWT bearer access token.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Credentials accepted; an access token is returned.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = TokenResponseDTO.class))),
            @ApiResponse(responseCode = "401", description = "The login or password is invalid.")
    })
    public ResponseEntity<TokenResponseDTO> login(@RequestBody LoginRequestDTO loginRequestDTO) {
        Authentication authentication = authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(loginRequestDTO.login(), loginRequestDTO.password()));

        return ResponseEntity.status(HttpStatus.OK).body(new TokenResponseDTO(jwtTokenService.generateToken(authentication.getName())));
    }

    @GetMapping("/me")
    @Operation(summary = "Get current login", description = "Returns the login associated with the authenticated bearer token.", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "The authenticated login is returned as plain text.", content = @Content(mediaType = "text/plain", schema = @Schema(type = "string", example = "sample.user"))),
            @ApiResponse(responseCode = "401", description = "Authentication is required or the bearer token is invalid.")
    })
    public ResponseEntity<String> login(Authentication authentication) {
        return ResponseEntity.status(HttpStatus.OK).body(authentication.getName());
    }

    @PostMapping("/logout")
    @Operation(summary = "Log out", description = "Logout is currently not implemented.", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "501", description = "Logout is not implemented; a plain-text message is returned.", content = @Content(mediaType = "text/plain", schema = @Schema(type = "string", example = "Logout endpoint not implemented"))),
            @ApiResponse(responseCode = "401", description = "Authentication is required or the bearer token is invalid.")
    })
    public ResponseEntity<String> logout() {
        return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED).body("Logout endpoint not implemented");
    }

    @PostMapping("/refresh")
    @Operation(summary = "Refresh access token", description = "Token refresh is currently not implemented.", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "501", description = "Token refresh is not implemented; a plain-text message is returned.", content = @Content(mediaType = "text/plain", schema = @Schema(type = "string", example = "Refresh endpoint not implemented"))),
            @ApiResponse(responseCode = "401", description = "Authentication is required or the bearer token is invalid.")
    })
    public ResponseEntity<String> refresh() {
        return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED).body("Refresh endpoint not implemented");
    }
}