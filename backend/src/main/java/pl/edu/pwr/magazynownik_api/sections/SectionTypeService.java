package pl.edu.pwr.magazynownik_api.sections;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionTypePatchRequestDTO;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionTypeRequestDTO;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionTypeResponseDTO;

import java.util.List;

@Service
public class SectionTypeService {
    private final SectionTypeRepository sectionTypeRepository;

    public SectionTypeService(SectionTypeRepository sectionTypeRepository) {
        this.sectionTypeRepository = sectionTypeRepository;
    }

    @Transactional(readOnly = true)
    public List<SectionTypeResponseDTO> getAll() {
        return sectionTypeRepository.findAll().stream().map(this::toSectionTypeResponseDTO).toList();
    }

    @Transactional(readOnly = true)
    public SectionTypeResponseDTO getById(Integer id) {
        return toSectionTypeResponseDTO(findSectionType(id));
    }

    @Transactional
    public SectionTypeResponseDTO create(SectionTypeRequestDTO request) {
        if (sectionTypeRepository.existsByCode(request.code())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Section type code already exists");
        }

        SectionType sectionType = new SectionType(request.code(), request.name(), request.canBeRoot(), request.isActive());

        return toSectionTypeResponseDTO(sectionTypeRepository.saveAndFlush(sectionType));
    }

    @Transactional
    public SectionTypeResponseDTO update(Integer id, SectionTypePatchRequestDTO request) {
        SectionType sectionType = findSectionType(id);

        if (request.code() != null) {
            if (sectionTypeRepository.existsByCodeAndIdNot(request.code(), id)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Section type code already exists");
            }

            sectionType.setCode(request.code());
        }

        if (request.name() != null) {
            sectionType.setName(request.name());
        }

        if (request.canBeRoot() != null) {
            sectionType.setCanBeRoot(request.canBeRoot());
        }

        if (request.isActive() != null) {
            sectionType.setIsActive(request.isActive());
        }

        return toSectionTypeResponseDTO(sectionTypeRepository.saveAndFlush(sectionType));
    }

    @Transactional
    public void delete(Integer id) {
        SectionType sectionType = findSectionType(id);

        try {
            sectionTypeRepository.delete(sectionType);
            sectionTypeRepository.flush();
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Section type is referenced by sections or parent pairs");
        }
    }

    private SectionType findSectionType(Integer id) {
        return sectionTypeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Section type not found"));
    }

    private SectionTypeResponseDTO toSectionTypeResponseDTO(SectionType sectionType) {
        return new SectionTypeResponseDTO(sectionType.getId(), sectionType.getCode(), sectionType.getName(),
                sectionType.getCanBeRoot(), sectionType.getIsActive());
    }
}