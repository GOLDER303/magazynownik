package pl.edu.pwr.magazynownik_api.units;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pl.edu.pwr.magazynownik_api.items.ItemModelRepository;
import pl.edu.pwr.magazynownik_api.units.dtos.UnitPatchRequestDTO;
import pl.edu.pwr.magazynownik_api.units.dtos.UnitRequestDTO;
import pl.edu.pwr.magazynownik_api.units.dtos.UnitResponseDTO;

import java.util.List;

@Service
public class UnitService {
    private final UnitRepository unitRepository;
    private final ItemModelRepository itemModelRepository;

    public UnitService(UnitRepository unitRepository, ItemModelRepository itemModelRepository) {
        this.unitRepository = unitRepository;
        this.itemModelRepository = itemModelRepository;
    }

    @Transactional(readOnly = true)
    public List<UnitResponseDTO> getAll() {
        return unitRepository.findAll().stream().map(this::toUnitResponseDTO).toList();
    }

    @Transactional(readOnly = true)
    public UnitResponseDTO getById(Integer id) {
        return toUnitResponseDTO(findUnit(id));
    }

    @Transactional
    public UnitResponseDTO create(UnitRequestDTO request) {
        if (unitRepository.existsBySymbol(request.symbol())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Unit symbol already exists");
        }

        Unit unit = new Unit();
        unit.setSymbol(request.symbol());
        unit.setName(request.name());
        unit.setAllowsFraction(request.allowsFraction() != null && request.allowsFraction());
        unit.setIsActive(request.isActive() == null || request.isActive());

        return toUnitResponseDTO(unitRepository.saveAndFlush(unit));
    }

    @Transactional
    public UnitResponseDTO update(Integer id, UnitPatchRequestDTO request) {
        Unit unit = findUnit(id);

        if (request.symbol() != null) {
            if (unitRepository.existsBySymbolAndIdNot(request.symbol(), id)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Unit symbol already exists");
            }

            unit.setSymbol(request.symbol());
        }

        if (request.name() != null) {
            unit.setName(request.name());
        }

        if (request.allowsFraction() != null) {
            unit.setAllowsFraction(request.allowsFraction());
        }

        if (request.isActive() != null) {
            unit.setIsActive(request.isActive());
        }

        return toUnitResponseDTO(unitRepository.saveAndFlush(unit));
    }

    @Transactional
    public void delete(Integer id) {
        Unit unit = findUnit(id);

        if (itemModelRepository.existsByUnit_Id(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Unit is referenced by item models");
        }

        try {
            unitRepository.delete(unit);
            unitRepository.flush();
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Unit is referenced by existing data");
        }
    }

    private Unit findUnit(Integer id) {
        return unitRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unit not found"));
    }

    private UnitResponseDTO toUnitResponseDTO(Unit unit) {
        return new UnitResponseDTO(unit.getId(), unit.getSymbol(), unit.getName(), unit.getAllowsFraction(), unit.getIsActive());
    }
}