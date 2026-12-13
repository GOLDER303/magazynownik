package pl.edu.pwr.magazynownik_api.cities;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pl.edu.pwr.magazynownik_api.cities.dtos.CityPatchRequestDTO;
import pl.edu.pwr.magazynownik_api.cities.dtos.CityRequestDTO;
import pl.edu.pwr.magazynownik_api.cities.dtos.CityResponseDTO;

import java.util.List;

@RestController
@RequestMapping("/cities")
public class CityController {
    private final CityService cityService;

    public CityController(CityService cityService) {
        this.cityService = cityService;
    }

    @GetMapping
    public ResponseEntity<List<CityResponseDTO>> getAll() {
        return ResponseEntity.ok(cityService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<CityResponseDTO> getById(@PathVariable Integer id) {
        return ResponseEntity.ok(cityService.getById(id));
    }

    @PostMapping
    public ResponseEntity<CityResponseDTO> create(@Valid @RequestBody CityRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(cityService.create(request));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<CityResponseDTO> update(@PathVariable Integer id, @Valid @RequestBody CityPatchRequestDTO request) {
        return ResponseEntity.ok(cityService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        cityService.delete(id);

        return ResponseEntity.noContent().build();
    }
}