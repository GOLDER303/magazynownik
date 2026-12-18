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
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionPatchRequestDTO;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionParentRequestDTO;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionPathResponseDTO;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionRequestDTO;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionResponseDTO;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionTreeResponseDTO;

import java.util.List;

@RestController
@RequestMapping("/sections")
public class SectionController {
    private final SectionService sectionService;

    public SectionController(SectionService sectionService) {
        this.sectionService = sectionService;
    }

    @GetMapping
    public ResponseEntity<List<SectionResponseDTO>> getAll() {
        return ResponseEntity.ok(sectionService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<SectionResponseDTO> getById(@PathVariable Integer id) {
        return ResponseEntity.ok(sectionService.getById(id));
    }

    @PostMapping
    public ResponseEntity<SectionResponseDTO> create(@Valid @RequestBody SectionRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(sectionService.create(request));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<SectionResponseDTO> update(@PathVariable Integer id, @Valid @RequestBody SectionPatchRequestDTO request) {
        return ResponseEntity.ok(sectionService.update(id, request));
    }

    @PatchMapping("/{id}/parent")
    public ResponseEntity<SectionResponseDTO> changeParent(@PathVariable Integer id,
                                                           @RequestBody SectionParentRequestDTO request) {
        return ResponseEntity.ok(sectionService.changeParent(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        sectionService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/tree")
    public ResponseEntity<List<SectionTreeResponseDTO>> getTree() {
        return ResponseEntity.ok(sectionService.getTree());
    }

    @GetMapping("/{id}/path")
    public ResponseEntity<SectionPathResponseDTO> getPath(@PathVariable Integer id) {
        return ResponseEntity.ok(sectionService.getPath(id));
    }
}