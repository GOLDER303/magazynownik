package pl.edu.pwr.magazynownik_api.addresses;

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
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pl.edu.pwr.magazynownik_api.addresses.dtos.AddressRequestDTO;
import pl.edu.pwr.magazynownik_api.addresses.dtos.AddressPatchRequestDTO;
import pl.edu.pwr.magazynownik_api.addresses.dtos.AddressResponseDTO;

import java.util.List;

@RestController
@RequestMapping("/addresses")
@Tag(name = "Addresses", description = "User postal address.")
@SecurityRequirement(name = "bearerAuth")
@ApiResponses(@ApiResponse(responseCode = "401", description = "Authentication is required or the bearer token is invalid."))
public class AddressController {
    private final AddressService addressService;

    public AddressController(AddressService addressService) {
        this.addressService = addressService;
    }

    @GetMapping
    @Operation(summary = "List addresses", description = "Returns all addresses.")
    @ApiResponse(responseCode = "200", description = "Addresses returned successfully.", content = @Content(mediaType = "application/json", array = @ArraySchema(schema = @Schema(implementation = AddressResponseDTO.class))))
    public ResponseEntity<List<AddressResponseDTO>> getAll() {
        return ResponseEntity.ok(addressService.getAll());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get an address", description = "Returns the address with the specified identifier.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Address returned successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = AddressResponseDTO.class))),
            @ApiResponse(responseCode = "404", description = "No address exists with this identifier.")
    })
    public ResponseEntity<AddressResponseDTO> getById(@Parameter(description = "Address identifier.", example = "1") @PathVariable Integer id) {
        return ResponseEntity.ok(addressService.getById(id));
    }

    @PostMapping
    @Operation(summary = "Create an address", description = "Creates an address. The referenced city must exist.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Address created successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = AddressResponseDTO.class))),
            @ApiResponse(responseCode = "400", description = "The request body violates address validation constraints."),
            @ApiResponse(responseCode = "404", description = "The referenced city does not exist.")
    })
    public ResponseEntity<AddressResponseDTO> create(@Valid @RequestBody AddressRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(addressService.create(request));
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Update an address", description = "Partially updates an address. Only supplied fields are changed.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Address updated successfully.", content = @Content(mediaType = "application/json", schema = @Schema(implementation = AddressResponseDTO.class))),
            @ApiResponse(responseCode = "400", description = "The request body violates address validation constraints."),
            @ApiResponse(responseCode = "404", description = "The address or referenced city does not exist.")
    })
    public ResponseEntity<AddressResponseDTO> update(@Parameter(description = "Address identifier.", example = "1") @PathVariable Integer id, @Valid @RequestBody AddressPatchRequestDTO request) {
        return ResponseEntity.ok(addressService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete an address", description = "Deletes an address that is not referenced by a user.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Address deleted successfully."),
            @ApiResponse(responseCode = "404", description = "No address exists with this identifier."),
            @ApiResponse(responseCode = "409", description = "The address is referenced by one or more users.")
    })
    public ResponseEntity<Void> delete(@Parameter(description = "Address identifier.", example = "1") @PathVariable Integer id) {
        addressService.delete(id);

        return ResponseEntity.noContent().build();
    }
}