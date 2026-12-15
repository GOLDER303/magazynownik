package pl.edu.pwr.magazynownik_api.sections;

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
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionTypePatchRequestDTO;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionTypeRequestDTO;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionTypeResponseDTO;

import java.util.List;

@RestController
@RequestMapping("/section-types")
@Tag(name = "Section types", description = "Warehouse section type reference data.")
@SecurityRequirement(name = "bearerAuth")
@ApiResponses(@ApiResponse(responseCode = "401", description = "Authentication is required or the bearer token is invalid."))
public class SectionTypeController {
    private final SectionTypeService sectionTypeService;

    public SectionTypeController(SectionTypeService sectionTypeService) {
        this.sectionTypeService = sectionTypeService;
    }

    @GetMapping
    @Operation(summary = "List section types", description = "Returns all section types.")
    @ApiResponse(responseCode = "200", description = "Section types returned successfully.", content = @Content(mediaType = "application/json", array = @ArraySchema(schema = @Schema(implementation = SectionTypeResponseDTO.class))))
    public ResponseEntity<List<SectionTypeResponseDTO>> getAll() {
        return ResponseEntity.ok(sectionTypeService.getAll());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a section type", description = "Returns the section type with the specified identifier.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Section type returned successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = SectionTypeResponseDTO.class))),
            @ApiResponse(responseCode = "404", description = "No section type exists with this identifier.")
    })
    public ResponseEntity<SectionTypeResponseDTO> getById(@Parameter(description = "Section type identifier.", example = "1") @PathVariable Integer id) {
        return ResponseEntity.ok(sectionTypeService.getById(id));
    }

    @PostMapping
    @Operation(summary = "Create a section type", description = "Creates a section type using its unique code and display name.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Section type created successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = SectionTypeResponseDTO.class))),
            @ApiResponse(responseCode = "400", description = "The request body violates section type validation constraints."),
            @ApiResponse(responseCode = "409", description = "A section type with this code already exists.")
    })
    public ResponseEntity<SectionTypeResponseDTO> create(@Valid @RequestBody SectionTypeRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(sectionTypeService.create(request));
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Update a section type", description = "Partially updates a section type. Only supplied fields are changed.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Section type updated successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = SectionTypeResponseDTO.class))),
            @ApiResponse(responseCode = "400", description = "The request body violates section type validation constraints."),
            @ApiResponse(responseCode = "404", description = "No section type exists with this identifier."),
            @ApiResponse(responseCode = "409", description = "A section type with this code already exists.")
    })
    public ResponseEntity<SectionTypeResponseDTO> update(@Parameter(description = "Section type identifier.", example = "1") @PathVariable Integer id, @Valid @RequestBody SectionTypePatchRequestDTO request) {
        return ResponseEntity.ok(sectionTypeService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a section type", description = "Deletes the specified section type when it is not referenced by warehouse sections.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Section type deleted successfully."),
            @ApiResponse(responseCode = "404", description = "No section type exists with this identifier."),
            @ApiResponse(responseCode = "409", description = "The section type is referenced by existing data.")
    })
    public ResponseEntity<Void> delete(@Parameter(description = "Section type identifier.", example = "1") @PathVariable Integer id) {
        sectionTypeService.delete(id);

        return ResponseEntity.noContent().build();
    }
}