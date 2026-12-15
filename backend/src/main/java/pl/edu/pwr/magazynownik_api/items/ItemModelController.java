package pl.edu.pwr.magazynownik_api.items;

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
import pl.edu.pwr.magazynownik_api.items.dtos.ItemModelPatchRequestDTO;
import pl.edu.pwr.magazynownik_api.items.dtos.ItemModelRequestDTO;
import pl.edu.pwr.magazynownik_api.items.dtos.ItemModelResponseDTO;

import java.util.List;

@RestController
@RequestMapping("/item-models")
@Tag(name = "Item models", description = "Catalog models that define warehouse items and their quantities.")
@SecurityRequirement(name = "bearerAuth")
@ApiResponses(@ApiResponse(responseCode = "401", description = "Authentication is required or the bearer token is invalid."))
public class ItemModelController {
    private final ItemModelService itemModelService;

    public ItemModelController(ItemModelService itemModelService) {
        this.itemModelService = itemModelService;
    }

    @GetMapping
    @Operation(summary = "List item models", description = "Returns all item models.")
    @ApiResponse(responseCode = "200", description = "Item models returned successfully.", content = @Content(mediaType = "application/json", array = @ArraySchema(schema = @Schema(implementation = ItemModelResponseDTO.class))))
    public ResponseEntity<List<ItemModelResponseDTO>> getAll() {
        return ResponseEntity.ok(itemModelService.getAll());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get an item model", description = "Returns the item model with the specified identifier.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Item model returned successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = ItemModelResponseDTO.class))),
            @ApiResponse(responseCode = "404", description = "No item model exists with this identifier.")
    })
    public ResponseEntity<ItemModelResponseDTO> getById(@Parameter(description = "Item model identifier.", example = "1") @PathVariable Integer id) {
        return ResponseEntity.ok(itemModelService.getById(id));
    }

    @PostMapping
    @Operation(summary = "Create an item model", description = "Creates an item model in an existing category, with an existing unit and an optional non-negative minimum quantity.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Item model created successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = ItemModelResponseDTO.class))),
            @ApiResponse(responseCode = "400", description = "The request body violates item model validation constraints."),
            @ApiResponse(responseCode = "404", description = "The referenced category or unit does not exist."),
            @ApiResponse(responseCode = "409", description = "The item model conflicts with existing catalog data.")
    })
    public ResponseEntity<ItemModelResponseDTO> create(@Valid @RequestBody ItemModelRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(itemModelService.create(request));
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Update an item model", description = "Partially updates an item model. Only supplied fields are changed.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Item model updated successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = ItemModelResponseDTO.class))),
            @ApiResponse(responseCode = "400", description = "The request body violates item model validation constraints."),
            @ApiResponse(responseCode = "404", description = "The item model or referenced category or unit does not exist."),
            @ApiResponse(responseCode = "409", description = "The item model conflicts with existing catalog data.")
    })
    public ResponseEntity<ItemModelResponseDTO> update(@Parameter(description = "Item model identifier.", example = "1") @PathVariable Integer id, @Valid @RequestBody ItemModelPatchRequestDTO request) {
        return ResponseEntity.ok(itemModelService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete an item model", description = "Deletes the specified item model when it is not referenced by stock or other data.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Item model deleted successfully."),
            @ApiResponse(responseCode = "404", description = "No item model exists with this identifier."),
            @ApiResponse(responseCode = "409", description = "The item model is referenced by existing data.")
    })
    public ResponseEntity<Void> delete(@Parameter(description = "Item model identifier.", example = "1") @PathVariable Integer id) {
        itemModelService.delete(id);

        return ResponseEntity.noContent().build();
    }
}