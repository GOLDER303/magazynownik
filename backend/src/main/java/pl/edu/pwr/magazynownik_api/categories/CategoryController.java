package pl.edu.pwr.magazynownik_api.categories;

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
import pl.edu.pwr.magazynownik_api.categories.dtos.CategoryPatchRequestDTO;
import pl.edu.pwr.magazynownik_api.categories.dtos.CategoryRequestDTO;
import pl.edu.pwr.magazynownik_api.categories.dtos.CategoryResponseDTO;

import java.util.List;

@RestController
@RequestMapping("/categories")
@Tag(name = "Categories", description = "Hierarchical warehouse item categories.")
@SecurityRequirement(name = "bearerAuth")
@ApiResponses(@ApiResponse(responseCode = "401", description = "Authentication is required or the bearer token is invalid."))
public class CategoryController {
    private final CategoryService categoryService;

    public CategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @GetMapping
    @Operation(summary = "List categories", description = "Returns all categories.")
    @ApiResponse(responseCode = "200", description = "Categories returned successfully.", content = @Content(mediaType = "application/json", array = @ArraySchema(schema = @Schema(implementation = CategoryResponseDTO.class))))
    public ResponseEntity<List<CategoryResponseDTO>> getAll() {
        return ResponseEntity.ok(categoryService.getAll());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a category", description = "Returns the category with the specified identifier.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Category returned successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = CategoryResponseDTO.class))),
            @ApiResponse(responseCode = "404", description = "No category exists with this identifier.")
    })
    public ResponseEntity<CategoryResponseDTO> getById(@Parameter(description = "Category identifier.", example = "1") @PathVariable Integer id) {
        return ResponseEntity.ok(categoryService.getById(id));
    }

    @PostMapping
    @Operation(summary = "Create a category", description = "Creates a category, optionally nested under an existing parent category.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Category created successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = CategoryResponseDTO.class))),
            @ApiResponse(responseCode = "400", description = "The request body violates category validation constraints."),
            @ApiResponse(responseCode = "404", description = "The specified parent category does not exist."),
            @ApiResponse(responseCode = "409", description = "A category with this name already exists under the parent.")
    })
    public ResponseEntity<CategoryResponseDTO> create(@Valid @RequestBody CategoryRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(categoryService.create(request));
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Update a category", description = "Partially updates a category. Only supplied fields are changed.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Category updated successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = CategoryResponseDTO.class))),
            @ApiResponse(responseCode = "400", description = "The request body violates category validation constraints."),
            @ApiResponse(responseCode = "404", description = "The category or specified parent does not exist."),
            @ApiResponse(responseCode = "409", description = "The update would create a duplicate name or category cycle.")
    })
    public ResponseEntity<CategoryResponseDTO> update(@Parameter(description = "Category identifier.", example = "1") @PathVariable Integer id, @Valid @RequestBody CategoryPatchRequestDTO request) {
        return ResponseEntity.ok(categoryService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a category", description = "Deletes a category that has no child categories or item models.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Category deleted successfully."),
            @ApiResponse(responseCode = "404", description = "No category exists with this identifier."),
            @ApiResponse(responseCode = "409", description = "The category is still referenced by categories, item models, or other data.")
    })
    public ResponseEntity<Void> delete(@Parameter(description = "Category identifier.", example = "1") @PathVariable Integer id) {
        categoryService.delete(id);

        return ResponseEntity.noContent().build();
    }
}