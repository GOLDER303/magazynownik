package pl.edu.pwr.magazynownik_api.auth;

import org.apache.tomcat.util.http.parser.Authorization;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pl.edu.pwr.magazynownik_api.auth.dtos.LoginRequestDTO;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final JwtTokenService jwtTokenService;
    private final AuthenticationManager authenticationManager;

    public AuthController(JwtTokenService jwtTokenService, AuthenticationManager authenticationManager) {
        this.jwtTokenService = jwtTokenService;
        this.authenticationManager = authenticationManager;
    }

    @PostMapping("/login")
    public ResponseEntity<String> login(@RequestBody LoginRequestDTO loginRequestDTO) {
        Authentication authentication = authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(loginRequestDTO.login(), loginRequestDTO.password()));

        return ResponseEntity.status(HttpStatus.OK).body(jwtTokenService.generateToken(authentication.getName()));
    }

    @GetMapping("/me")
    public ResponseEntity<String> login(Authentication authentication) {
        return ResponseEntity.status(HttpStatus.OK).body(authentication.getName());
    }

    @PostMapping("/logout")
    public ResponseEntity<String> logout() {
        return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED).body("Logout endpoint not implemented");
    }

    @PostMapping("/refresh")
    public ResponseEntity<String> refresh() {
        return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED).body("Refresh endpoint not implemented");
    }
}