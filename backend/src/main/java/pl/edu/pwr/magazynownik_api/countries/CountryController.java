package pl.edu.pwr.magazynownik_api.countries;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pl.edu.pwr.magazynownik_api.countries.dtos.CountryPatchRequestDTO;
import pl.edu.pwr.magazynownik_api.countries.dtos.CountryRequestDTO;
import pl.edu.pwr.magazynownik_api.countries.dtos.CountryResponseDTO;

import java.util.List;

@RestController
@RequestMapping("/countries")
public class CountryController {
    private final CountryService countryService;

    public CountryController(CountryService countryService) {
        this.countryService = countryService;
    }

    @GetMapping
    public ResponseEntity<List<CountryResponseDTO>> getAll() {
        return ResponseEntity.ok(countryService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<CountryResponseDTO> getById(@PathVariable Integer id) {
        return ResponseEntity.ok(countryService.getById(id));
    }

    @PostMapping
    public ResponseEntity<CountryResponseDTO> create(@Valid @RequestBody CountryRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(countryService.create(request));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<CountryResponseDTO> update(@PathVariable Integer id, @Valid @RequestBody CountryPatchRequestDTO request) {
        return ResponseEntity.ok(countryService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        countryService.delete(id);

        return ResponseEntity.noContent().build();
    }
}