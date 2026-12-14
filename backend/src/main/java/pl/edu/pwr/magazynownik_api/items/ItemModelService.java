package pl.edu.pwr.magazynownik_api.items;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pl.edu.pwr.magazynownik_api.categories.Category;
import pl.edu.pwr.magazynownik_api.categories.CategoryRepository;
import pl.edu.pwr.magazynownik_api.items.dtos.ItemModelPatchRequestDTO;
import pl.edu.pwr.magazynownik_api.items.dtos.ItemModelRequestDTO;
import pl.edu.pwr.magazynownik_api.items.dtos.ItemModelResponseDTO;
import pl.edu.pwr.magazynownik_api.units.Unit;
import pl.edu.pwr.magazynownik_api.units.UnitRepository;

import java.util.List;

@Service
public class ItemModelService {
    private final ItemModelRepository itemModelRepository;
    private final CategoryRepository categoryRepository;
    private final UnitRepository unitRepository;

    public ItemModelService(ItemModelRepository itemModelRepository, CategoryRepository categoryRepository, UnitRepository unitRepository) {
        this.itemModelRepository = itemModelRepository;
        this.categoryRepository = categoryRepository;
        this.unitRepository = unitRepository;
    }

    @Transactional(readOnly = true)
    public List<ItemModelResponseDTO> getAll() {
        return itemModelRepository.findAll().stream().map(this::toItemModelResponseDTO).toList();
    }

    @Transactional(readOnly = true)
    public ItemModelResponseDTO getById(Integer id) {
        return toItemModelResponseDTO(findItemModel(id));
    }

    @Transactional
    public ItemModelResponseDTO create(ItemModelRequestDTO request) {
        if (itemModelRepository.existsByName(request.name())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Item model name already exists");
        }

        if (itemModelRepository.existsByShortName(request.shortName())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Item model short name already exists");
        }

        ItemModel itemModel = new ItemModel(findCategory(request.categoryId()), request.name(), request.shortName(),
                request.kind(), findUnit(request.unitId()), request.minQuantity(), request.description(), request.isActive());

        return toItemModelResponseDTO(itemModelRepository.saveAndFlush(itemModel));
    }

    @Transactional
    public ItemModelResponseDTO update(Integer id, ItemModelPatchRequestDTO request) {
        ItemModel itemModel = findItemModel(id);

        if (request.name() != null) {
            if (itemModelRepository.existsByNameAndIdNot(request.name(), id)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Item model name already exists");
            }

            itemModel.setName(request.name());
        }

        if (request.shortName() != null) {
            if (itemModelRepository.existsByShortNameAndIdNot(request.shortName(), id)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Item model short name already exists");
            }

            itemModel.setShortName(request.shortName());
        }

        if (request.categoryId() != null) {
            itemModel.setCategory(findCategory(request.categoryId()));
        }

        if (request.kind() != null) {
            itemModel.setKind(request.kind());
        }

        if (request.unitId() != null) {
            itemModel.setUnit(findUnit(request.unitId()));
        }

        if (request.minQuantity() != null) {
            itemModel.setMinQuantity(request.minQuantity());
        }

        if (request.description() != null) {
            itemModel.setDescription(request.description());
        }

        if (request.isActive() != null) {
            itemModel.setIsActive(request.isActive());
        }

        return toItemModelResponseDTO(itemModelRepository.saveAndFlush(itemModel));
    }

    @Transactional
    public void delete(Integer id) {
        ItemModel itemModel = findItemModel(id);

        try {
            itemModelRepository.delete(itemModel);
            itemModelRepository.flush();
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Item model is referenced by existing stock");
        }
    }

    private ItemModel findItemModel(Integer id) {
        return itemModelRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Item model not found"));
    }

    private Category findCategory(Integer id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));
    }

    private Unit findUnit(Integer id) {
        return unitRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unit not found"));
    }

    private ItemModelResponseDTO toItemModelResponseDTO(ItemModel itemModel) {
        return new ItemModelResponseDTO(itemModel.getId(), itemModel.getCategory().getId(), itemModel.getName(),
                itemModel.getShortName(), itemModel.getKind(), itemModel.getUnit().getId(), itemModel.getMinQuantity(),
                itemModel.getDescription(), itemModel.getIsActive());
    }
}