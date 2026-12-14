package pl.edu.pwr.magazynownik_api.sections;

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
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionTypePatchRequestDTO;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionTypeRequestDTO;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionTypeResponseDTO;

import java.util.List;

@RestController
@RequestMapping("/section-types")
public class SectionTypeController {
    private final SectionTypeService sectionTypeService;

    public SectionTypeController(SectionTypeService sectionTypeService) {
        this.sectionTypeService = sectionTypeService;
    }

    @GetMapping
    public ResponseEntity<List<SectionTypeResponseDTO>> getAll() {
        return ResponseEntity.ok(sectionTypeService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<SectionTypeResponseDTO> getById(@PathVariable Integer id) {
        return ResponseEntity.ok(sectionTypeService.getById(id));
    }

    @PostMapping
    public ResponseEntity<SectionTypeResponseDTO> create(@Valid @RequestBody SectionTypeRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(sectionTypeService.create(request));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<SectionTypeResponseDTO> update(@PathVariable Integer id, @Valid @RequestBody SectionTypePatchRequestDTO request) {
        return ResponseEntity.ok(sectionTypeService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        sectionTypeService.delete(id);

        return ResponseEntity.noContent().build();
    }
}