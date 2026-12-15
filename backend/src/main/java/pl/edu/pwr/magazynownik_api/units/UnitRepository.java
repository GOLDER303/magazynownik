package pl.edu.pwr.magazynownik_api.units;

import org.springframework.data.jpa.repository.JpaRepository;

public interface UnitRepository extends JpaRepository<Unit, Integer> {
    boolean existsBySymbol(String symbol);

    boolean existsBySymbolAndIdNot(String symbol, Integer id);
}