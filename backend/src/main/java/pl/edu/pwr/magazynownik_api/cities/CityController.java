package pl.edu.pwr.magazynownik_api.cities;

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
import pl.edu.pwr.magazynownik_api.cities.dtos.CityPatchRequestDTO;
import pl.edu.pwr.magazynownik_api.cities.dtos.CityRequestDTO;
import pl.edu.pwr.magazynownik_api.cities.dtos.CityResponseDTO;

import java.util.List;

@RestController
@RequestMapping("/cities")
@Tag(name = "Cities", description = "Cities associated with countries and addresses.")
@SecurityRequirement(name = "bearerAuth")
@ApiResponses(@ApiResponse(responseCode = "401", description = "Authentication is required or the bearer token is invalid."))
public class CityController {
    private final CityService cityService;

    public CityController(CityService cityService) {
        this.cityService = cityService;
    }

    @GetMapping
    @Operation(summary = "List cities", description = "Returns all cities.")
    @ApiResponse(responseCode = "200", description = "Cities returned successfully.", content = @Content(mediaType = "application/json", array = @ArraySchema(schema = @Schema(implementation = CityResponseDTO.class))))
    public ResponseEntity<List<CityResponseDTO>> getAll() {
        return ResponseEntity.ok(cityService.getAll());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a city", description = "Returns the city with the specified identifier.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "City returned successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = CityResponseDTO.class))),
            @ApiResponse(responseCode = "404", description = "No city exists with this identifier.")
    })
    public ResponseEntity<CityResponseDTO> getById(@Parameter(description = "City identifier.", example = "1") @PathVariable Integer id) {
        return ResponseEntity.ok(cityService.getById(id));
    }

    @PostMapping
    @Operation(summary = "Create a city", description = "Creates a city in an existing country.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "City created successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = CityResponseDTO.class))),
            @ApiResponse(responseCode = "400", description = "The request body violates city validation constraints."),
            @ApiResponse(responseCode = "404", description = "The specified country does not exist."),
            @ApiResponse(responseCode = "409", description = "A city with this name already exists in the country.")
    })
    public ResponseEntity<CityResponseDTO> create(@Valid @RequestBody CityRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(cityService.create(request));
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Update a city", description = "Partially updates a city. Only supplied fields are changed.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "City updated successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = CityResponseDTO.class))),
            @ApiResponse(responseCode = "400", description = "The request body violates city validation constraints."),
            @ApiResponse(responseCode = "404", description = "The city or specified country does not exist."),
            @ApiResponse(responseCode = "409", description = "A city with this name already exists in the country.")
    })
    public ResponseEntity<CityResponseDTO> update(@Parameter(description = "City identifier.", example = "1") @PathVariable Integer id, @Valid @RequestBody CityPatchRequestDTO request) {
        return ResponseEntity.ok(cityService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a city", description = "Deletes the specified city when no business rules or references prevent deletion.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "City deleted successfully."),
            @ApiResponse(responseCode = "404", description = "No city exists with this identifier."),
            @ApiResponse(responseCode = "409", description = "The city is referenced by existing data.")
    })
    public ResponseEntity<Void> delete(@Parameter(description = "City identifier.", example = "1") @PathVariable Integer id) {
        cityService.delete(id);

        return ResponseEntity.noContent().build();
    }
}