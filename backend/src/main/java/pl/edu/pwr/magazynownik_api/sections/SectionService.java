package pl.edu.pwr.magazynownik_api.sections;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionPatchRequestDTO;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionParentRequestDTO;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionPathResponseDTO;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionRequestDTO;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionResponseDTO;
import pl.edu.pwr.magazynownik_api.sections.dtos.SectionTreeResponseDTO;

import java.util.List;

@Service
public class SectionService {
    private final SectionRepository sectionRepository;
    private final SectionTypeRepository sectionTypeRepository;

    public SectionService(SectionRepository sectionRepository, SectionTypeRepository sectionTypeRepository) {
        this.sectionRepository = sectionRepository;
        this.sectionTypeRepository = sectionTypeRepository;
    }

    @Transactional(readOnly = true)
    public List<SectionResponseDTO> getAll() {
        return sectionRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public SectionResponseDTO getById(Integer id) {
        return toResponse(findSection(id));
    }

    @Transactional
    public SectionResponseDTO create(SectionRequestDTO request) {
        Section parent = request.parentSectionId() == null ? null : findSection(request.parentSectionId());
        SectionType sectionType = findSectionType(request.sectionTypeId());
        Section section = new Section(parent, request.sectionName(), sectionType, request.isActive());

        return saveAndMap(section);
    }

    @Transactional
    public SectionResponseDTO update(Integer id, SectionPatchRequestDTO request) {
        Section section = findSection(id);

        if (request.parentSectionId() != null) {
            section.setParentSection(findSection(request.parentSectionId()));
        }
        if (request.sectionName() != null) {
            section.setSectionName(request.sectionName());
        }
        if (request.sectionTypeId() != null) {
            section.setSectionType(findSectionType(request.sectionTypeId()));
        }
        if (request.isActive() != null) {
            section.setIsActive(request.isActive());
        }

        return saveAndMap(section);
    }

    @Transactional
    public SectionResponseDTO changeParent(Integer id, SectionParentRequestDTO request) {
        Section section = findSection(id);
        Section parent = request.parentSectionId() == null ? null : findSection(request.parentSectionId());
        section.setParentSection(parent);
        return saveAndMap(section);
    }

    @Transactional
    public void delete(Integer id) {
        Section section = findSection(id);

        if (sectionRepository.existsByParentSection_Id(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Section has child sections");
        }

        try {
            sectionRepository.delete(section);
            sectionRepository.flush();
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Section is referenced by existing data");
        }
    }

    @Transactional(readOnly = true)
    public List<SectionTreeResponseDTO> getTree() {
        throw new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED, "Section tree query is not implemented");
    }

    @Transactional(readOnly = true)
    public SectionPathResponseDTO getPath(Integer id) {
        throw new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED, "Section path query is not implemented");
    }

    private Section findSection(Integer id) {
        return sectionRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Section not found"));
    }

    private SectionType findSectionType(Integer id) {
        return sectionTypeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Section type not found"));
    }

    private SectionResponseDTO saveAndMap(Section section) {
        try {
            return toResponse(sectionRepository.saveAndFlush(section));
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Section violates a database hierarchy constraint");
        }
    }

    private SectionResponseDTO toResponse(Section section) {
        Integer parentId = section.getParentSection() == null ? null : section.getParentSection().getId();
        return new SectionResponseDTO(section.getId(), parentId, section.getSectionName(),
                section.getSectionType().getId(), section.getIsActive());
    }
}