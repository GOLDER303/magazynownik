package pl.edu.pwr.magazynownik_api.units;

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
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pl.edu.pwr.magazynownik_api.units.dtos.UnitPatchRequestDTO;
import pl.edu.pwr.magazynownik_api.units.dtos.UnitRequestDTO;
import pl.edu.pwr.magazynownik_api.units.dtos.UnitResponseDTO;

import java.util.List;

@RestController
@RequestMapping("/units")
@Tag(name = "Units", description = "Units of measure used by item models.")
@SecurityRequirement(name = "bearerAuth")
@ApiResponses(@ApiResponse(responseCode = "401", description = "Authentication is required or the bearer token is invalid."))
public class UnitController {
    private final UnitService unitService;

    public UnitController(UnitService unitService) {
        this.unitService = unitService;
    }

    @GetMapping
    @Operation(summary = "List units", description = "Returns all units of measure.")
    @ApiResponse(responseCode = "200", description = "Units returned successfully.", content = @Content(mediaType = "application/json", array = @ArraySchema(schema = @Schema(implementation = UnitResponseDTO.class))))
    public ResponseEntity<List<UnitResponseDTO>> getAll() {
        return ResponseEntity.ok(unitService.getAll());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a unit", description = "Returns the unit with the specified identifier.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Unit returned successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = UnitResponseDTO.class))),
            @ApiResponse(responseCode = "404", description = "No unit exists with this identifier.")
    })
    public ResponseEntity<UnitResponseDTO> getById(@Parameter(description = "Unit identifier.", example = "1") @PathVariable Integer id) {
        return ResponseEntity.ok(unitService.getById(id));
    }

    @PostMapping
    @Operation(summary = "Create a unit", description = "Creates a unit of measure using its symbol and display name.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Unit created successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = UnitResponseDTO.class))),
            @ApiResponse(responseCode = "400", description = "The request body violates unit validation constraints."),
            @ApiResponse(responseCode = "409", description = "A unit with this symbol already exists.")
    })
    public ResponseEntity<UnitResponseDTO> create(@Valid @RequestBody UnitRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(unitService.create(request));
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Update a unit", description = "Partially updates a unit of measure. Only supplied fields are changed.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Unit updated successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = UnitResponseDTO.class))),
            @ApiResponse(responseCode = "400", description = "The request body violates unit validation constraints."),
            @ApiResponse(responseCode = "404", description = "No unit exists with this identifier."),
            @ApiResponse(responseCode = "409", description = "A unit with this symbol already exists.")
    })
    public ResponseEntity<UnitResponseDTO> update(@Parameter(description = "Unit identifier.", example = "1") @PathVariable Integer id, @Valid @RequestBody UnitPatchRequestDTO request) {
        return ResponseEntity.ok(unitService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a unit", description = "Deletes the specified unit when it is not used by item models.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Unit deleted successfully."),
            @ApiResponse(responseCode = "404", description = "No unit exists with this identifier."),
            @ApiResponse(responseCode = "409", description = "The unit is referenced by existing item models.")
    })
    public ResponseEntity<Void> delete(@Parameter(description = "Unit identifier.", example = "1") @PathVariable Integer id) {
        unitService.delete(id);
        return ResponseEntity.noContent().build();
    }
}