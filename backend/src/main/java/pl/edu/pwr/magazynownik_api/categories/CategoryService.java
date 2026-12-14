package pl.edu.pwr.magazynownik_api.categories;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pl.edu.pwr.magazynownik_api.categories.dtos.CategoryPatchRequestDTO;
import pl.edu.pwr.magazynownik_api.categories.dtos.CategoryRequestDTO;
import pl.edu.pwr.magazynownik_api.categories.dtos.CategoryResponseDTO;
import pl.edu.pwr.magazynownik_api.items.ItemModelRepository;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class CategoryService {
    private final CategoryRepository categoryRepository;
    private final ItemModelRepository itemModelRepository;

    public CategoryService(CategoryRepository categoryRepository, ItemModelRepository itemModelRepository) {
        this.categoryRepository = categoryRepository;
        this.itemModelRepository = itemModelRepository;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponseDTO> getAll() {
        return categoryRepository.findAll().stream().map(this::toCategoryResponseDTO).toList();
    }

    @Transactional(readOnly = true)
    public CategoryResponseDTO getById(Integer id) {
        return toCategoryResponseDTO(findCategory(id));
    }

    @Transactional
    public CategoryResponseDTO create(CategoryRequestDTO request) {
        Category parent = request.parentId() == null ? null : findCategory(request.parentId());

        if (nameExists(parent, request.name(), null)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Category name already exists under this parent");
        }

        Category category = new Category();
        category.setParent(parent);
        category.setName(request.name());
        category.setIsActive(request.isActive() == null || request.isActive());

        return toCategoryResponseDTO(categoryRepository.saveAndFlush(category));
    }

    @Transactional
    public CategoryResponseDTO update(Integer id, CategoryPatchRequestDTO request) {
        Category category = findCategory(id);
        Category parent = category.getParent();

        if (request.parentId() != null) {
            parent = findCategory(request.parentId());
            ensureNoCycle(id, parent);
        }

        String name = request.name() == null ? category.getName() : request.name();

        if (nameExists(parent, name, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Category name already exists under this parent");
        }

        if (request.parentId() != null) {
            category.setParent(parent);
        }

        if (request.name() != null) {
            category.setName(name);
        }

        if (request.isActive() != null) {
            category.setIsActive(request.isActive());
        }

        return toCategoryResponseDTO(categoryRepository.saveAndFlush(category));
    }

    @Transactional
    public void delete(Integer id) {
        Category category = findCategory(id);

        if (categoryRepository.existsByParent_Id(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Category has child categories");
        }

        if (itemModelRepository.existsByCategory_Id(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Category is referenced by item models");
        }

        try {
            categoryRepository.delete(category);
            categoryRepository.flush();
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Category is referenced by existing data");
        }
    }

    private Category findCategory(Integer id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));
    }

    private boolean nameExists(Category parent, String name, Integer exceptId) {
        if (parent == null) {
            return exceptId == null
                    ? categoryRepository.existsByParentIsNullAndName(name)
                    : categoryRepository.existsByParentIsNullAndNameAndIdNot(name, exceptId);
        }

        return exceptId == null
                ? categoryRepository.existsByParent_IdAndName(parent.getId(), name)
                : categoryRepository.existsByParent_IdAndNameAndIdNot(parent.getId(), name, exceptId);
    }

    private void ensureNoCycle(Integer categoryId, Category newParent) {
        Set<Integer> visitedIds = new HashSet<>();
        Category ancestor = newParent;

        while (ancestor != null) {
            Integer ancestorId = ancestor.getId();

            if (categoryId.equals(ancestorId) || !visitedIds.add(ancestorId)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Category parent would create a cycle");
            }

            ancestor = ancestor.getParent();
        }
    }

    private CategoryResponseDTO toCategoryResponseDTO(Category category) {
        Integer parentId = category.getParent() == null ? null : category.getParent().getId();

        return new CategoryResponseDTO(category.getId(), parentId, category.getName(), category.getIsActive());
    }
}