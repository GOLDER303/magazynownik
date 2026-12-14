package pl.edu.pwr.magazynownik_api.sections;

import org.springframework.data.jpa.repository.JpaRepository;

public interface SectionTypeRepository extends JpaRepository<SectionType, Integer> {
    boolean existsByCode(String code);

    boolean existsByCodeAndIdNot(String code, Integer id);
}