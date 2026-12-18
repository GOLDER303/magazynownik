package pl.edu.pwr.magazynownik_api.items;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;

public interface ItemRepository extends JpaRepository<Item, Integer> {
    @Query(value = "SELECT fn_get_item_available_qty(:itemId)", nativeQuery = true)
    BigDecimal getAvailableQuantity(@Param("itemId") Integer itemId);
}