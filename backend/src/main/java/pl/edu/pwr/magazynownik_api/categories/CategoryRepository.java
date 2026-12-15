package pl.edu.pwr.magazynownik_api.categories;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, Integer> {
    boolean existsByParentIsNullAndName(String name);

    boolean existsByParentIsNullAndNameAndIdNot(String name, Integer id);

    boolean existsByParent_IdAndName(Integer parentId, String name);

    boolean existsByParent_IdAndNameAndIdNot(Integer parentId, String name, Integer id);

    boolean existsByParent_Id(Integer parentId);
}