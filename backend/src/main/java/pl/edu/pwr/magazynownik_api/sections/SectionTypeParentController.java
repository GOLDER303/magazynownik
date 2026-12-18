package pl.edu.pwr.magazynownik_api.sections;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionTypeParentRequestDTO;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionTypeParentResponseDTO;

import java.util.List;

@RestController
@RequestMapping("/section-type-parent-pairs")
public class SectionTypeParentController {
    private final SectionTypeParentService sectionTypeParentService;

    public SectionTypeParentController(SectionTypeParentService sectionTypeParentService) {
        this.sectionTypeParentService = sectionTypeParentService;
    }

    @GetMapping
    public ResponseEntity<List<SectionTypeParentResponseDTO>> getAll() {
        return ResponseEntity.ok(sectionTypeParentService.getAll());
    }

    @GetMapping("/{childTypeId}/{parentTypeId}")
    public ResponseEntity<SectionTypeParentResponseDTO> getById(@PathVariable Integer childTypeId,
                                                                 @PathVariable Integer parentTypeId) {
        return ResponseEntity.ok(sectionTypeParentService.getById(childTypeId, parentTypeId));
    }

    @PostMapping
    public ResponseEntity<SectionTypeParentResponseDTO> create(@Valid @RequestBody SectionTypeParentRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(sectionTypeParentService.create(request));
    }

    @DeleteMapping("/{childTypeId}/{parentTypeId}")
    public ResponseEntity<Void> delete(@PathVariable Integer childTypeId, @PathVariable Integer parentTypeId) {
        sectionTypeParentService.delete(childTypeId, parentTypeId);
        return ResponseEntity.noContent().build();
    }
}