package pl.edu.pwr.magazynownik_api.items;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ItemModelRepository extends JpaRepository<ItemModel, Integer> {
    boolean existsByName(String name);

    boolean existsByNameAndIdNot(String name, Integer id);

    boolean existsByShortName(String shortName);

    boolean existsByShortNameAndIdNot(String shortName, Integer id);

    boolean existsByCategory_Id(Integer categoryId);

    boolean existsByUnit_Id(Integer unitId);
}