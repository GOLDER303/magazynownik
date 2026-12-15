package pl.edu.pwr.magazynownik_api.countries;

import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pl.edu.pwr.magazynownik_api.countries.dtos.CountryPatchRequestDTO;
import pl.edu.pwr.magazynownik_api.countries.dtos.CountryRequestDTO;
import pl.edu.pwr.magazynownik_api.countries.dtos.CountryResponseDTO;

import java.util.List;

@RestController
@RequestMapping("/countries")
@Tag(name = "Countries", description = "Country reference data used by cities.")
@SecurityRequirement(name = "bearerAuth")
@ApiResponses(@ApiResponse(responseCode = "401", description = "Authentication is required or the bearer token is invalid."))
public class CountryController {
    private final CountryService countryService;

    public CountryController(CountryService countryService) {
        this.countryService = countryService;
    }

    @GetMapping
    @Operation(summary = "List countries", description = "Returns all countries.")
    @ApiResponse(responseCode = "200", description = "Countries returned successfully.", content = @Content(mediaType = "application/json", array = @ArraySchema(schema = @Schema(implementation = CountryResponseDTO.class))))
    public ResponseEntity<List<CountryResponseDTO>> getAll() {
        return ResponseEntity.ok(countryService.getAll());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a country", description = "Returns the country with the specified identifier.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Country returned successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = CountryResponseDTO.class))),
            @ApiResponse(responseCode = "404", description = "No country exists with this identifier.")
    })
    public ResponseEntity<CountryResponseDTO> getById(@Parameter(description = "Country identifier.", example = "1") @PathVariable Integer id) {
        return ResponseEntity.ok(countryService.getById(id));
    }

    @PostMapping
    @Operation(summary = "Create a country", description = "Creates a country using its country code and display name.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Country created successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = CountryResponseDTO.class))),
            @ApiResponse(responseCode = "400", description = "The request body violates country validation constraints."),
            @ApiResponse(responseCode = "409", description = "A country with this code already exists.")
    })
    public ResponseEntity<CountryResponseDTO> create(@Valid @RequestBody CountryRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(countryService.create(request));
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Update a country", description = "Partially updates a country. Only supplied fields are changed.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Country updated successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = CountryResponseDTO.class))),
            @ApiResponse(responseCode = "400", description = "The request body violates country validation constraints."),
            @ApiResponse(responseCode = "404", description = "No country exists with this identifier."),
            @ApiResponse(responseCode = "409", description = "A country with this code already exists.")
    })
    public ResponseEntity<CountryResponseDTO> update(@Parameter(description = "Country identifier.", example = "1") @PathVariable Integer id, @Valid @RequestBody CountryPatchRequestDTO request) {
        return ResponseEntity.ok(countryService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a country", description = "Deletes the specified country when it is not referenced by cities or other data.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Country deleted successfully."),
            @ApiResponse(responseCode = "404", description = "No country exists with this identifier."),
            @ApiResponse(responseCode = "409", description = "The country is referenced by existing data.")
    })
    public ResponseEntity<Void> delete(@Parameter(description = "Country identifier.", example = "1") @PathVariable Integer id) {
        countryService.delete(id);

        return ResponseEntity.noContent().build();
    }
}