package pl.edu.pwr.magazynownik_api.items;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pl.edu.pwr.magazynownik_api.enums.ItemKind;
import pl.edu.pwr.magazynownik_api.items.dtos.ItemAvailabilityResponseDTO;
import pl.edu.pwr.magazynownik_api.items.dtos.ItemPatchRequestDTO;
import pl.edu.pwr.magazynownik_api.items.dtos.ItemRequestDTO;
import pl.edu.pwr.magazynownik_api.items.dtos.ItemResponseDTO;
import pl.edu.pwr.magazynownik_api.sections.Section;
import pl.edu.pwr.magazynownik_api.sections.SectionRepository;

import java.math.BigDecimal;
import java.util.List;

@Service
public class ItemService {
    private final ItemRepository itemRepository;
    private final ItemModelRepository itemModelRepository;
    private final SectionRepository sectionRepository;

    public ItemService(ItemRepository itemRepository, ItemModelRepository itemModelRepository,
                       SectionRepository sectionRepository) {
        this.itemRepository = itemRepository;
        this.itemModelRepository = itemModelRepository;
        this.sectionRepository = sectionRepository;
    }

    @Transactional(readOnly = true)
    public List<ItemResponseDTO> getAll() {
        return itemRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public ItemResponseDTO getById(Integer id) {
        return toResponse(findItem(id));
    }

    @Transactional
    public ItemResponseDTO create(ItemRequestDTO request) {
        ItemModel itemModel = findItemModel(request.itemModelId());
        Section section = findSection(request.sectionId());
        BigDecimal quantity = request.quantity() == null ? BigDecimal.ZERO : request.quantity();
        String serialNumber = normalizeSerialNumber(request.serialNumber());
        validateItemKind(itemModel, serialNumber);
        Item item = new Item(itemModel, section, serialNumber, quantity, request.isActive());

        return saveAndMap(item);
    }

    @Transactional
    public ItemResponseDTO update(Integer id, ItemPatchRequestDTO request) {
        Item item = findItem(id);
        if (!item.getVersion().equals(request.version())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Item version is stale");
        }

        if (request.itemModelId() != null) {
            item.setItemModel(findItemModel(request.itemModelId()));
        }
        if (request.sectionId() != null) {
            item.setSection(findSection(request.sectionId()));
        }
        if (request.serialNumber() != null) {
            item.setSerialNumber(normalizeSerialNumber(request.serialNumber()));
        }
        if (request.quantity() != null) {
            item.setQuantity(request.quantity());
        }
        if (request.isActive() != null) {
            item.setIsActive(request.isActive());
        }

        validateItemKind(item.getItemModel(), item.getSerialNumber());
        return saveAndMap(item);
    }

    @Transactional
    public void delete(Integer id) {
        Item item = findItem(id);
        try {
            itemRepository.delete(item);
            itemRepository.flush();
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Item is referenced by existing loans");
        }
    }

    @Transactional(readOnly = true)
    public ItemAvailabilityResponseDTO getAvailability(Integer id) {
        findItem(id);
        return new ItemAvailabilityResponseDTO(id, itemRepository.getAvailableQuantity(id));
    }

    private Item findItem(Integer id) {
        return itemRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Item not found"));
    }

    private ItemModel findItemModel(Integer id) {
        return itemModelRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Item model not found"));
    }

    private Section findSection(Integer id) {
        return sectionRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Section not found"));
    }

    private void validateItemKind(ItemModel itemModel, String serialNumber) {
        if (itemModel.getKind() == ItemKind.serializable && (serialNumber == null || serialNumber.isBlank())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A serial number is required for serializable item models");
        }
        if (itemModel.getKind() == ItemKind.consumable && serialNumber != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Consumable item models cannot have a serial number");
        }
    }

    private String normalizeSerialNumber(String serialNumber) {
        return serialNumber != null && serialNumber.isBlank() ? null : serialNumber;
    }

    private ItemResponseDTO saveAndMap(Item item) {
        try {
            return toResponse(itemRepository.saveAndFlush(item));
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Item conflicts with existing stock data");
        } catch (ObjectOptimisticLockingFailureException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Item was modified by another request");
        }
    }

    private ItemResponseDTO toResponse(Item item) {
        return new ItemResponseDTO(item.getId(), item.getItemModel().getId(), item.getSection().getId(),
                item.getSerialNumber(), item.getQuantity(), item.getIsActive(), item.getVersion(), item.getCreatedAt());
    }
}