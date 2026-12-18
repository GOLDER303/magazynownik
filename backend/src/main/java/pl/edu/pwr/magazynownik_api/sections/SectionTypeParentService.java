package pl.edu.pwr.magazynownik_api.sections;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionTypeParentRequestDTO;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionTypeParentResponseDTO;

import java.util.List;

@Service
public class SectionTypeParentService {
    private final SectionTypeParentRepository sectionTypeParentRepository;
    private final SectionTypeRepository sectionTypeRepository;
    private final SectionRepository sectionRepository;

    public SectionTypeParentService(SectionTypeParentRepository sectionTypeParentRepository,
                                    SectionTypeRepository sectionTypeRepository, SectionRepository sectionRepository) {
        this.sectionTypeParentRepository = sectionTypeParentRepository;
        this.sectionTypeRepository = sectionTypeRepository;
        this.sectionRepository = sectionRepository;
    }

    @Transactional(readOnly = true)
    public List<SectionTypeParentResponseDTO> getAll() {
        return sectionTypeParentRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional
    public SectionTypeParentResponseDTO create(SectionTypeParentRequestDTO request) {
        SectionTypeParentId id = new SectionTypeParentId(request.childTypeId(), request.parentTypeId());
        if (sectionTypeParentRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Section type parent pair already exists");
        }
        findSectionType(request.childTypeId());
        findSectionType(request.parentTypeId());

        try {
            return toResponse(sectionTypeParentRepository.saveAndFlush(
                    new SectionTypeParent(request.childTypeId(), request.parentTypeId())));
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Section type parent pair conflicts with existing data");
        }
    }

    @Transactional(readOnly = true)
    public SectionTypeParentResponseDTO getById(Integer childTypeId, Integer parentTypeId) {
        SectionTypeParentId id = new SectionTypeParentId(childTypeId, parentTypeId);
        SectionTypeParent pair = sectionTypeParentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Section type parent pair not found"));
        return toResponse(pair);
    }

    @Transactional
    public void delete(Integer childTypeId, Integer parentTypeId) {
        SectionTypeParentId id = new SectionTypeParentId(childTypeId, parentTypeId);
        SectionTypeParent pair = sectionTypeParentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Section type parent pair not found"));
        if (sectionRepository.existsBySectionType_IdAndParentSection_SectionType_Id(childTypeId, parentTypeId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Section type parent pair is used by existing sections");
        }
        sectionTypeParentRepository.delete(pair);
    }

    private SectionType findSectionType(Integer id) {
        return sectionTypeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Section type not found"));
    }

    private SectionTypeParentResponseDTO toResponse(SectionTypeParent pair) {
        return new SectionTypeParentResponseDTO(pair.getId().getChildTypeId(), pair.getId().getParentTypeId());
    }
}