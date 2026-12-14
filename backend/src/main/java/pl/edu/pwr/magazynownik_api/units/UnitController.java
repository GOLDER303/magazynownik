package pl.edu.pwr.magazynownik_api.units;

import jakarta.validation.Valid;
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
public class UnitController {
    private final UnitService unitService;

    public UnitController(UnitService unitService) {
        this.unitService = unitService;
    }

    @GetMapping
    public ResponseEntity<List<UnitResponseDTO>> getAll() {
        return ResponseEntity.ok(unitService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<UnitResponseDTO> getById(@PathVariable Integer id) {
        return ResponseEntity.ok(unitService.getById(id));
    }

    @PostMapping
    public ResponseEntity<UnitResponseDTO> create(@Valid @RequestBody UnitRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(unitService.create(request));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<UnitResponseDTO> update(@PathVariable Integer id, @Valid @RequestBody UnitPatchRequestDTO request) {
        return ResponseEntity.ok(unitService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        unitService.delete(id);
        return ResponseEntity.noContent().build();
    }
}